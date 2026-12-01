// Confetti burst and the friendly pencil mascot.

export function confetti(n = 160) {
  const cv = document.getElementById('confetti');
  const c = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  c.scale(dpr, dpr);
  const colors = ['#FF4D4D', '#FF9F1C', '#FFD93D', '#8BE04E', '#4CC9F0', '#8E5CF7', '#FF77C8'];
  const parts = Array.from({ length: n }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 200,
    y: innerHeight * 0.45,
    vx: (Math.random() - 0.5) * 16,
    vy: -Math.random() * 16 - 6,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    s: 6 + Math.random() * 8,
    col: colors[(Math.random() * colors.length) | 0],
    star: Math.random() < 0.25,
  }));
  const t0 = performance.now();
  const frame = (now) => {
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.r);
      c.fillStyle = p.col;
      if (p.star) { c.font = `${p.s * 2}px sans-serif`; c.fillText('⭐', 0, 0); } else c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      c.restore();
    }
    if (now - t0 < 3500) requestAnimationFrame(frame); else c.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(frame);
}

// Stars fly up from the drawing after each step.
export function floatStars(host, count) {
  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    s.className = 'fly-star';
    s.textContent = '⭐';
    s.style.left = `${35 + i * 15}%`;
    s.style.animationDelay = `${i * 0.15}s`;
    host.append(s);
    setTimeout(() => s.remove(), 1600 + i * 150);
  }
}

export const mascot = () => `
<svg class="mascot" viewBox="0 0 120 130" aria-hidden="true">
  <g class="m-body">
    <rect x="36" y="8" width="48" height="22" rx="10" fill="#FF77C8" stroke="#2B2D42" stroke-width="3"/>
    <rect x="36" y="26" width="48" height="10" fill="#C9CED6" stroke="#2B2D42" stroke-width="3"/>
    <path d="M36,36 H84 V92 H36 Z" fill="#FFD93D" stroke="#2B2D42" stroke-width="3"/>
    <path d="M52,36 V92 M68,36 V92" stroke="#F2B807" stroke-width="3"/>
    <path d="M36,92 L60,124 L84,92 Z" fill="#FFE3B3" stroke="#2B2D42" stroke-width="3" stroke-linejoin="round"/>
    <path d="M52,113 L60,124 L68,113 Z" fill="#2B2D42"/>
    <g class="m-eyes">
      <circle cx="50" cy="55" r="8" fill="#fff" stroke="#2B2D42" stroke-width="2.5"/>
      <circle cx="70" cy="55" r="8" fill="#fff" stroke="#2B2D42" stroke-width="2.5"/>
      <circle cx="52" cy="56" r="3.5" fill="#2B2D42"/>
      <circle cx="72" cy="56" r="3.5" fill="#2B2D42"/>
    </g>
    <circle cx="43" cy="71" r="4.5" fill="#FF77C8" opacity=".55"/>
    <circle cx="77" cy="71" r="4.5" fill="#FF77C8" opacity=".55"/>
    <path class="m-mouth" d="M51,70 Q60,80 69,70 Z" fill="#E63946" stroke="#2B2D42" stroke-width="2.5" stroke-linejoin="round"/>
  </g>
</svg>`;
