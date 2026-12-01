// SVG overlay that shows lesson steps: the animated "pencil" draws each new
// line, then it stays as a dashed line to trace (or fades in "watch" mode).

const NS = 'http://www.w3.org/2000/svg';

export class Guide {
  constructor(host) {
    this.host = host;
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('viewBox', '0 0 400 400');
    this.svg.classList.add('guide');
    this.pen = document.createElement('div');
    this.pen.className = 'pen';
    this.pen.textContent = '✏️';
    host.append(this.svg, this.pen);
    this.token = 0;
  }

  clear() {
    this.token++;
    this.svg.replaceChildren();
    this.pen.classList.remove('on');
  }

  add(d, cls) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', cls);
    this.svg.append(p);
    return p;
  }

  // Draw the paths one by one with a moving pencil. Resolves to the path
  // elements, or null when a newer animation or clear() cancelled this one.
  async animate(paths, cls = 'g-anim', slow = 1) {
    const my = ++this.token;
    const els = [];
    this.pen.classList.add('on');
    for (const d of paths) {
      const el = this.add(d, cls);
      els.push(el);
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len} ${len}`;
      el.style.strokeDashoffset = len;
      const dur = Math.max(450, Math.min(2600, len * 5)) * slow;
      const t0 = performance.now();
      await new Promise((resolve) => {
        const frame = (now) => {
          if (my !== this.token) return resolve();
          const t = Math.min(1, (now - t0) / dur);
          const k = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in-out
          el.style.strokeDashoffset = len * (1 - k);
          const pt = el.getPointAtLength(len * k);
          this.pen.style.left = `${pt.x / 4}%`;
          this.pen.style.top = `${pt.y / 4}%`;
          if (t < 1) requestAnimationFrame(frame); else resolve();
        };
        requestAnimationFrame(frame);
      });
      if (my !== this.token) return null;
      el.style.strokeDasharray = '';
      el.style.strokeDashoffset = '';
    }
    this.pen.classList.remove('on');
    return els;
  }

  // Points along a path every `step` units (lesson coordinates).
  sample(d, step = 6) {
    const p = this.add(d, 'g-hidden');
    const len = p.getTotalLength();
    const pts = [];
    for (let s = 0; s <= len; s += step) {
      const q = p.getPointAtLength(s);
      pts.push([q.x, q.y]);
    }
    p.remove();
    return pts;
  }
}
