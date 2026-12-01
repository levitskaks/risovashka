// Path helpers for lessons (400x400 coordinates).
const r1 = (n) => Math.round(n * 10) / 10;

export const c = (x, y, r) => `M${x - r},${y} a${r},${r} 0 1,0 ${2 * r},0 a${r},${r} 0 1,0 ${-2 * r},0`;
export const e = (x, y, rx, ry) => `M${x - rx},${y} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;

// Five-point star, first point at the top.
export function star(cx, cy, R, r) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r : R;
    return `${r1(cx + d * Math.cos(a))},${r1(cy + d * Math.sin(a))}`;
  });
  return `M${pts.join(' L')} Z`;
}

// Rain drop with the point at (x, y).
export const drop = (x, y) => `M${x},${y} Q${x + 14},${y + 20} ${x + 9},${y + 27} Q${x},${y + 34} ${x - 9},${y + 27} Q${x - 14},${y + 20} ${x},${y} Z`;

// Wavy ring of n bumps around a circle (a lion's mane, a cloud ring).
export function scallop(cx, cy, R, n, b) {
  const pt = (a, r) => `${r1(cx + r * Math.cos(a))},${r1(cy + r * Math.sin(a))}`;
  let d = `M${pt(-Math.PI / 2, R)}`;
  for (let i = 1; i <= n; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    d += ` Q${pt(a - Math.PI / n, R + 2 * b)} ${pt(a, R)}`;
  }
  return `${d} Z`;
}

// Heart centred at (x, y), about 2*s wide.
export const heart = (x, y, s) =>
  `M${x},${y - s * 0.4} C${x},${y - s} ${x - s},${y - s} ${x - s},${y - s * 0.4} C${x - s},${y + s * 0.2} ${x},${y + s * 0.6} ${x},${y + s} C${x},${y + s * 0.6} ${x + s},${y + s * 0.2} ${x + s},${y - s * 0.4} C${x + s},${y - s} ${x},${y - s} ${x},${y - s * 0.4} Z`;
