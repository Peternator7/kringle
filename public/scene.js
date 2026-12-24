// Draws the tree. Two aligned drawings share the same branches: a dark pencil
// skeleton, and a detailed one that only shows where a lit bulb reveals it.

import { STAR, STARTS } from './tree.js';

export const LIGHTS = [
  [200, 58],
  [153, 166], [247, 164],
  [107, 266], [201, 268], [294, 265],
  [60, 366], [154, 369], [247, 367], [340, 366],
];
const COLORS = ['#ffd65c', '#ff6b5e', '#58c4ff', '#4fe08d', '#ffb338', '#dd98ff', '#58c4ff', '#ff6b5e', '#4fe08d', '#ffb338'];
const GLOW_RADIUS = 118;

const BRANCHES = [
  { w: 5, pts: [[201, 74], [197, 130], [204, 200], [197, 290], [203, 380], [199, 478]] },
  { w: 2.6, pts: [[199, 108], [172, 124], [140, 131]] },
  { w: 2.6, pts: [[198, 114], [228, 125], [262, 128]] },
  { w: 3, pts: [[203, 194], [150, 219], [90, 229]] },
  { w: 3, pts: [[202, 202], [252, 221], [312, 227]] },
  { w: 3.4, pts: [[198, 286], [130, 312], [42, 329]] },
  { w: 3.4, pts: [[199, 294], [270, 316], [358, 328]] },
  { w: 1.6, pts: [[199, 146], [188, 153], [183, 150]] },
  { w: 1.6, pts: [[201, 242], [222, 250], [232, 247]] },
  { w: 1.6, pts: [[202, 400], [176, 412], [160, 411]] },
  { w: 1.6, pts: [[201, 418], [226, 427], [238, 424]] },
];

// Small seeded generator, so the tree is equally scraggly on every visit.
let seed = 25;
const rand = (lo, hi) => {
  seed = (seed * 16807) % 2147483647;
  return lo + (seed / 2147483647) * (hi - lo);
};
const f = (n) => n.toFixed(1);

// Smooth curve through the points, as a list of samples.
function sample(pts, step = 5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const n = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t
        + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
        + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)));
    }
  }
  out.push(pts.at(-1));
  return out;
}
const line = (pts) => `M${pts.map((p) => p.map(f).join(' ')).join('L')}`;

const curves = BRANCHES.map((b) => ({ ...b, line: sample(b.pts) }));

function hangers() {
  return LIGHTS.slice(1).map(([x, y]) => {
    let best = [x, y - 40];
    let gap = Infinity;
    for (const c of curves.slice(1, 7)) {
      for (const p of c.line) {
        const d = Math.abs(p[0] - x);
        if (p[1] < y && y - p[1] < 75 && d < gap) { gap = d; best = p; }
      }
    }
    return `M${f(best[0])} ${f(best[1])}L${x} ${y - 28}`;
  }).join('');
}

function details() {
  let needles = '', dark = '', snow = '', bark = '';
  curves.forEach((c, i) => {
    if (i === 0) {
      c.line.forEach(([x, y], k) => { if (k % 2) bark += `M${f(x - 1.5)} ${f(y)}l${f(rand(1, 3))} ${f(rand(3, 6))}`; });
      return;
    }
    const last = c.line.length - 1;
    c.line.forEach(([x, y], k) => {
      if (k < 2) return;
      const [px, py] = c.line[k - 1];
      const angle = Math.atan2(y - py, x - px);
      for (const side of [-1, 1]) {
        for (let n = 0; n < 2; n++) {
          const a = angle + side * rand(0.45, 1.15);
          const len = rand(7, 14) * (k > last - 3 ? 0.8 : 1);
          const d = `M${f(x)} ${f(y)}l${f(Math.cos(a) * len)} ${f(Math.sin(a) * len)}`;
          if (n) needles += d; else dark += d;
        }
      }
    });
    if (c.w > 2) {
      const from = Math.floor(last * 0.3);
      snow += line(c.line.slice(from, from + Math.ceil(last * 0.28)).map(([x, y]) => [x, y - 3]));
      snow += line(c.line.slice(Math.floor(last * 0.75), last).map(([x, y]) => [x, y - 3]));
    }
  });
  return { needles, dark, snow, bark };
}

const GARLAND = ['M150 133Q196 176 256 131', 'M98 231Q200 330 304 229', 'M50 331Q120 424 200 340Q282 424 350 330'];
const ORNAMENTS = [[184, 128, '#ff6b5e'], [152, 224, '#58c4ff'], [250, 226, '#ffd65c'], [106, 326, '#ffd65c'], [296, 326, '#dd98ff']];
const PRESENTS = [[118, 446, 42, 32, '#d9483f', '#ffe08a'], [228, 440, 36, 38, '#3a8fd6', '#ffffff'], [268, 454, 46, 24, '#3fae6b', '#ff8d80']];

function decorations(lit) {
  const stroke = 'stroke="#3c4c7c" fill="none" stroke-width="1.3"';
  const garland = GARLAND.map((d) => (lit
    ? `<path d="${d}" fill="none" stroke="#c8902c" stroke-width="5"/><path d="${d}" fill="none" stroke="#ffe39a" stroke-width="5" stroke-dasharray="2 5"/>`
    : `<path d="${d}" ${stroke} stroke-dasharray="3 3"/>`)).join('');
  const ornaments = ORNAMENTS.map(([x, y, c]) => `<path d="M${x} ${y - 8}v8" stroke="${lit ? '#d8c48a' : '#3c4c7c'}"/>`
    + `<circle cx="${x}" cy="${y + 8}" r="8" ${lit ? `fill="${c}"` : stroke}/>`
    + (lit ? `<circle cx="${x - 3}" cy="${y + 5}" r="2" fill="#fffc"/>` : '')).join('');
  const presents = PRESENTS.map(([x, y, w, h, c, r]) => {
    const m = x + w / 2;
    const ribbon = `M${m} ${y}v${h}M${x} ${y + h / 2}h${w}M${m} ${y}q-12 -14 -14 -3q2 5 14 3q12 -14 14 -3q-2 5 -14 3`;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" ${lit ? `fill="${c}"` : stroke}/>`
      + `<path d="${ribbon}" fill="none" stroke="${lit ? r : '#3c4c7c'}" stroke-width="${lit ? 3 : 1.3}"/>`;
  }).join('');
  return `<g data-decor="garland">${garland}</g><g data-decor="ornaments">${ornaments}</g><g data-decor="presents">${presents}</g>`;
}

const starPath = (r) => `M${Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const q = i % 2 ? r * 0.58 : r;
  return `${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`;
}).join('L')}Z`;
const BULB = 'M-13 -21C-28 -10 -27 14 -12 23Q0 31 12 23C27 14 28 -10 13 -21Z';

export function drawTree(svg) {
  const d = details();
  const strokes = (color, extra = 0) => curves
    .map((c) => `<path d="${line(c.line)}" stroke="${color}" stroke-width="${c.w + extra}"/>`).join('');
  const circles = (cls, fill) => LIGHTS.map(([x, y], i) =>
    `<circle class="${cls}" data-i="${i}" cx="${x}" cy="${y}" r="${GLOW_RADIUS}" fill="${fill(i)}" style="--d:${(-i * 1.3).toFixed(1)}s"/>`).join('');
  const colorFill = (i) => `url(#glow${i})`;

  svg.innerHTML = `
    <defs>
      <radialGradient id="soft"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      ${COLORS.map((c, i) => `<radialGradient id="glow${i}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".4" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
      <mask id="reveal" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="700">${circles('reveal', () => 'url(#soft)')}</mask>
      ${[['bank', '#2b3c6c'], ['bankLit', '#dfe9ff']].map(([id, c]) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="465" x2="0" y2="525"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('')}
    </defs>
    ${circles('glow', colorFill)}
    <path d="M-1200 478Q-500 462 -60 480Q60 462 200 474T460 470Q900 460 1600 478V540H-1200Z" fill="url(#bank)"/>
    <g fill="none" stroke-linecap="round">${strokes('#35446f')}<path d="${hangers()}" stroke="#35446f" stroke-width="1.4"/></g>
    ${decorations(false)}
    <g mask="url(#reveal)">
      <path d="M-1200 478Q-500 462 -60 480Q60 462 200 474T460 470Q900 460 1600 478V540H-1200Z" fill="url(#bankLit)"/>
      <g fill="none" stroke-linecap="round">
        ${strokes('#7a5638', 0.8)}
        <path d="${d.bark}" stroke="#b98a5c" stroke-width="1"/>
        <path d="${d.dark}" stroke="#1f7a4a" stroke-width="1.7"/>
        <path d="${d.needles}" stroke="#49b36f" stroke-width="1.4"/>
        <path d="${d.snow}" stroke="#f4f8ff" stroke-width="4.5"/>
        <path d="${hangers()}" stroke="#6c8f5e" stroke-width="1.6"/>
      </g>
      ${decorations(true)}
    </g>
    ${circles('tint', colorFill)}
    <path id="wire"/>
    <circle id="flare" cx="${LIGHTS[STAR][0]}" cy="${LIGHTS[STAR][1]}" r="190" fill="url(#glow0)"/>
    ${LIGHTS.map(([x, y], i) => `
      <g class="light${i === STAR ? ' star' : ''}" data-i="${i}" transform="translate(${x} ${y})" style="--c:${COLORS[i]}" role="button" tabindex="0">
        <circle r="42" fill="transparent"/>
        ${i === STAR ? '' : '<rect class="cap" x="-8" y="-29" width="16" height="9" rx="2"/>'}
        <path class="glass" d="${i === STAR ? starPath(40) : BULB}"/>
        ${STARTS.includes(i) ? '<path class="socket" d="M0 28v5M-4 42v6M4 42v6"/><rect class="socket plug" x="-8" y="33" width="16" height="9" rx="3"/>' : ''}
        <text y="${i === STAR ? 9 : 10}"></text>
      </g>`).join('')}`;
}

export const pathLine = (path) => (path.length > 1 ? line(path.map((i) => LIGHTS[i])) : '');

// The light at a point in tree coordinates, or -1.
export function lightAt(x, y, radius) {
  let best = -1;
  let gap = radius;
  LIGHTS.forEach(([lx, ly], i) => {
    const d = Math.hypot(lx - x, ly - y);
    if (d < gap) { gap = d; best = i; }
  });
  return best;
}

export function startSnow(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  let w, h;
  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * scale; canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };
  resize();
  addEventListener('resize', resize);
  const flakes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.9, s: 12 + Math.random() * 22, p: Math.random() * 7,
  }));
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#dfe8ff';
    for (const k of flakes) {
      k.y += (k.s * dt) / h;
      if (k.y > 1.02) { k.y = -0.02; k.x = Math.random(); }
      ctx.globalAlpha = 0.2 + k.r * 0.18;
      ctx.beginPath();
      ctx.arc(k.x * w + Math.sin(now / 1900 + k.p) * 12, k.y * h, k.r, 0, 7);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
