// Drawing board: two canvas layers at a fixed 1024x1024 resolution.
//   paint layer (bottom): fills, marker, rainbow, glitter
//   line layer  (top):    pencil lines, stamps, colouring-page outlines
// Paint goes under the lines so colouring never covers the outline.
// Every action is an op, so undo is "drop last op and replay".

export const SIZE = 1024;
export const K = SIZE / 400; // lesson coordinates are 0..400

export const PALETTE = [
  ['#FF4D4D', 'Красный'], ['#FF9F1C', 'Оранжевый'], ['#FFD93D', 'Жёлтый'],
  ['#8BE04E', 'Салатовый'], ['#2EB872', 'Зелёный'], ['#4CC9F0', 'Голубой'],
  ['#3A86FF', 'Синий'], ['#8E5CF7', 'Фиолетовый'], ['#FF77C8', 'Розовый'],
  ['#A0522D', 'Коричневый'], ['#FFD6B0', 'Бежевый'], ['#9AA0A6', 'Серый'],
  ['#2B2D42', 'Чёрный'], ['#FFFFFF', 'Белый'],
];

export const TOOLS = {
  pencil:  { icon: '✏️', name: 'Карандаш', widths: [5, 9, 15] },
  marker:  { icon: '🖍️', name: 'Фломастер', widths: [16, 30, 52] },
  rainbow: { icon: '🌈', name: 'Радуга', widths: [16, 30, 52] },
  glitter: { icon: '✨', name: 'Блёстки', widths: [24, 40, 64] },
  fill:    { icon: '🪣', name: 'Заливка', widths: [0, 0, 0] },
  stamp:   { icon: '⭐', name: 'Наклейки', widths: [70, 110, 160] },
  eraser:  { icon: '🧽', name: 'Ластик', widths: [22, 44, 80] },
};

const SPARKLE = ['#FFD93D', '#FF77C8', '#4CC9F0', '#FFFFFF', '#8E5CF7', '#8BE04E'];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function canvas(cls) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  if (cls) cv.className = cls;
  return cv;
}

export class Board {
  constructor(host) {
    this.host = host;
    this.paintCv = canvas('layer paint');
    this.lineCv = canvas('layer line');
    host.append(this.paintCv, this.lineCv);
    this.pc = this.paintCv.getContext('2d', { willReadFrequently: true });
    this.lc = this.lineCv.getContext('2d', { willReadFrequently: true });
    this.maskCv = canvas();
    this.mc = this.maskCv.getContext('2d', { willReadFrequently: true });

    this.ops = [];
    this.tool = 'pencil';
    this.color = '#2B2D42';
    this.size = 1;
    this.stamp = '⭐';
    this.enabled = true;
    this.borderPaths = null; // invisible fill borders (lesson outline)
    this.onChange = null;
    this.cur = null;

    host.addEventListener('pointerdown', (e) => this.down(e));
    host.addEventListener('pointermove', (e) => this.move(e));
    host.addEventListener('pointerup', (e) => this.up(e));
    host.addEventListener('pointercancel', (e) => this.up(e));
    host.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  pt(e) {
    const r = this.host.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE];
  }

  get width() { return TOOLS[this.tool].widths[this.size]; }

  down(e) {
    if (!this.enabled || this.cur) return;
    e.preventDefault();
    this.host.setPointerCapture?.(e.pointerId);
    const [x, y] = this.pt(e);
    if (this.tool === 'fill') return this.commit({ type: 'fill', x, y, color: this.color });
    if (this.tool === 'stamp') return this.commit({ type: 'stamp', x, y, stamp: this.stamp, w: this.width });
    this.pid = e.pointerId;
    this.cur = {
      type: 'stroke', tool: this.tool, color: this.color, w: this.width,
      seed: (Math.random() * 1e9) | 0, hue: (Math.random() * 360) | 0, points: [[x, y]],
    };
    this.segment(this.cur, 0);
  }

  move(e) {
    if (!this.cur || e.pointerId !== this.pid) return;
    const evs = e.getCoalescedEvents?.() || [e];
    for (const ev of evs) {
      const p = this.pt(ev);
      const last = this.cur.points.at(-1);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue;
      this.cur.points.push(p);
      this.segment(this.cur, this.cur.points.length - 1);
    }
  }

  up(e) {
    if (!this.cur || e.pointerId !== this.pid) return;
    const op = this.cur;
    this.cur = null;
    this.ops.push(op);
    this.onChange?.(op);
  }

  commit(op) {
    this.apply(op);
    this.ops.push(op);
    this.onChange?.(op);
  }

  // ---- rendering ----
  segment(op, i) {
    const p = op.points[i];
    const q = op.points[i - 1] || p;
    if (i === 0) op._r = rng(op.seed);
    const ctx = op.tool === 'pencil' ? this.lc : this.pc;
    if (op.tool === 'glitter') return this.sparkle(op, p);
    const targets = op.tool === 'eraser' ? [this.lc, this.pc] : [ctx];
    for (const c of targets) {
      c.save();
      c.globalCompositeOperation = op.tool === 'eraser' ? 'destination-out' : 'source-over';
      c.strokeStyle = c.fillStyle = op.tool === 'rainbow' ? `hsl(${(op.hue + i * 5) % 360} 90% 60%)` : op.color;
      c.lineWidth = op.w;
      c.lineCap = c.lineJoin = 'round';
      if (i === 0) {
        c.beginPath();
        c.arc(p[0], p[1], op.w / 2, 0, Math.PI * 2);
        c.fill();
      } else {
        c.beginPath();
        c.moveTo(q[0], q[1]);
        c.lineTo(p[0], p[1]);
        c.stroke();
      }
      c.restore();
    }
  }

  sparkle(op, p) {
    const r = op._r;
    const c = this.pc;
    for (let k = 0; k < 2; k++) {
      const a = r() * Math.PI * 2;
      const d = r() * op.w;
      const x = p[0] + Math.cos(a) * d;
      const y = p[1] + Math.sin(a) * d;
      const s = 3 + r() * 7;
      c.fillStyle = SPARKLE[(r() * SPARKLE.length) | 0];
      c.beginPath();
      if (r() < 0.5) {
        c.arc(x, y, s / 2, 0, Math.PI * 2);
      } else { // four-point star
        c.moveTo(x, y - s);
        c.quadraticCurveTo(x, y, x + s, y);
        c.quadraticCurveTo(x, y, x, y + s);
        c.quadraticCurveTo(x, y, x - s, y);
        c.quadraticCurveTo(x, y, x, y - s);
      }
      c.fill();
    }
  }

  apply(op) {
    if (op.type === 'stroke') op.points.forEach((_, i) => this.segment(op, i));
    else if (op.type === 'fill') this.flood(op);
    else if (op.type === 'stamp') {
      const c = this.lc;
      c.save();
      c.font = `${op.w}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(op.stamp, op.x, op.y);
      c.restore();
    } else if (op.type === 'outline') this.strokePaths(this.lc, op.paths, '#2B2D42', 3.4);
  }

  strokePaths(c, paths, color, width) {
    c.save();
    c.setTransform(K, 0, 0, K, 0, 0);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = c.lineJoin = 'round';
    for (const d of paths) c.stroke(new Path2D(d));
    c.restore();
  }

  redraw() {
    this.pc.clearRect(0, 0, SIZE, SIZE);
    this.lc.clearRect(0, 0, SIZE, SIZE);
    for (const op of this.ops) this.apply(op);
  }

  undo(min = 0) {
    if (this.ops.length <= min) return false;
    this.ops.pop();
    this.redraw();
    return true;
  }

  clear() {
    this.ops = [];
    this.redraw();
  }

  // ---- flood fill bounded by lines (+ invisible lesson outline) ----
  flood(op) {
    const W = SIZE;
    const m = this.mc;
    m.clearRect(0, 0, W, W);
    m.drawImage(this.lineCv, 0, 0);
    if (this.borderPaths) this.strokePaths(m, this.borderPaths, '#000', 2.4);
    const md = m.getImageData(0, 0, W, W).data;
    const wall = new Uint8Array(W * W);
    for (let i = 0; i < wall.length; i++) wall[i] = md[i * 4 + 3] > 90 ? 1 : 0;

    let sx = Math.max(0, Math.min(W - 1, Math.round(op.x)));
    let sy = Math.max(0, Math.min(W - 1, Math.round(op.y)));
    let start = sy * W + sx;
    if (wall[start]) { // tapped on a line: look for a free pixel nearby
      start = -1;
      for (let rr = 1; rr < 14 && start < 0; rr++) {
        for (const [dx, dy] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr]]) {
          const x = sx + dx, y = sy + dy;
          if (x >= 0 && y >= 0 && x < W && y < W && !wall[y * W + x]) { start = y * W + x; break; }
        }
      }
      if (start < 0) return;
    }

    const filled = new Uint8Array(W * W);
    const stack = [start];
    while (stack.length) {
      let p = stack.pop();
      if (filled[p] || wall[p]) continue;
      let x = p % W;
      while (x > 0 && !wall[p - 1] && !filled[p - 1]) { p--; x--; }
      let up = false, down = false;
      const y = (p / W) | 0;
      while (x < W && !wall[p] && !filled[p]) {
        filled[p] = 1;
        if (y > 0) {
          const u = p - W;
          if (!wall[u] && !filled[u]) { if (!up) { stack.push(u); up = true; } } else up = false;
        }
        if (y < W - 1) {
          const d = p + W;
          if (!wall[d] && !filled[d]) { if (!down) { stack.push(d); down = true; } } else down = false;
        }
        p++; x++;
      }
    }

    // grow 3px into the lines so no white seam remains under anti-aliased edges
    for (let pass = 0; pass < 3; pass++) {
      const grow = [];
      for (let i = W; i < W * W - W; i++) {
        if (!filled[i] && wall[i] && (filled[i - 1] || filled[i + 1] || filled[i - W] || filled[i + W])) grow.push(i);
      }
      for (const i of grow) filled[i] = 1;
    }

    const img = this.pc.getImageData(0, 0, W, W);
    const d = img.data;
    const [r, g, b] = hexRgb(op.color);
    for (let i = 0; i < filled.length; i++) {
      if (!filled[i]) continue;
      const k = i * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
    }
    this.pc.putImageData(img, 0, 0);
  }

  // ---- export ----
  toBlob() {
    const out = canvas();
    const c = out.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, SIZE, SIZE);
    c.drawImage(this.paintCv, 0, 0);
    c.drawImage(this.lineCv, 0, 0);
    return new Promise((res) => out.toBlob(res, 'image/png'));
  }

  isEmpty() { return this.ops.length === 0; }
}
