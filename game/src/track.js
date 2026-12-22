// The circuit: one closed spline, sampled once. Every other module asks this
// file where the road is, how far along it a kart sits, and what is scenery.

export const TRACK_WIDTH = 168;
export const TOTAL_LAPS = 3;

// Control points of "Lantern Bay": a fast top straight, a hairpin by the
// water on the right, then a tightening left that punishes greedy lines.
const CONTROL = [
  [0, -560], [430, -520], [720, -260], [640, 60], [850, 320],
  [560, 590], [170, 490], [-90, 680], [-500, 580], [-750, 260],
  [-570, -40], [-800, -360], [-430, -600],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

const SAMPLES_PER_SEGMENT = 64;
export const POINTS = [];
for (let i = 0; i < CONTROL.length; i++) {
  const p0 = CONTROL[(i - 1 + CONTROL.length) % CONTROL.length];
  const p1 = CONTROL[i];
  const p2 = CONTROL[(i + 1) % CONTROL.length];
  const p3 = CONTROL[(i + 2) % CONTROL.length];
  for (let j = 0; j < SAMPLES_PER_SEGMENT; j++) {
    POINTS.push(catmull(p0, p1, p2, p3, j / SAMPLES_PER_SEGMENT));
  }
}

// Cumulative arc length, tangent and curvature for every sample.
export const LENGTHS = [0];
for (let i = 1; i <= POINTS.length; i++) {
  const a = POINTS[i - 1], b = POINTS[i % POINTS.length];
  LENGTHS.push(LENGTHS[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
export const TRACK_LENGTH = LENGTHS[POINTS.length];

export function pointAt(distance, lane = 0) {
  let d = ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  let lo = 0, hi = POINTS.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (LENGTHS[mid + 1] < d) lo = mid + 1; else hi = mid;
  }
  const a = POINTS[lo % POINTS.length];
  const b = POINTS[(lo + 1) % POINTS.length];
  const seg = Math.max(1, LENGTHS[lo + 1] - LENGTHS[lo]);
  const t = (d - LENGTHS[lo]) / seg;
  const x = a[0] + (b[0] - a[0]) * t;
  const y = a[1] + (b[1] - a[1]) * t;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return {
    x: x + Math.cos(angle + Math.PI / 2) * lane,
    y: y + Math.sin(angle + Math.PI / 2) * lane,
    angle, index: lo % POINTS.length,
  };
}

// How sharply the road bends near a distance: AI brakes for this, and the
// racing line (laneOffsetAt) swings wide before a bend and clips its apex.
export function curvatureAt(distance) {
  const a = pointAt(distance).angle;
  const b = pointAt(distance + 190).angle;
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function racingLaneAt(distance) {
  return Math.max(-52, Math.min(52, -curvatureAt(distance + 60) * 95));
}

// Nearest road sample to a kart, searched in a window around its last index
// so a kart beside a parallel straight never teleports across the infield.
export function locate(x, y, hintIndex = 0) {
  let best = hintIndex, bestDist = Infinity;
  for (let k = -42; k <= 42; k++) {
    const i = ((hintIndex + k) % POINTS.length + POINTS.length) % POINTS.length;
    const dx = POINTS[i][0] - x, dy = POINTS[i][1] - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  const p = POINTS[best];
  const next = POINTS[(best + 1) % POINTS.length];
  const angle = Math.atan2(next[1] - p[1], next[0] - p[0]);
  const side = Math.sign((x - p[0]) * Math.cos(angle + Math.PI / 2) + (y - p[1]) * Math.sin(angle + Math.PI / 2)) || 1;
  return {
    index: best,
    distance: LENGTHS[best],
    offRoadBy: Math.sqrt(bestDist),
    lane: side * Math.sqrt(bestDist),
    angle,
  };
}

// The gravel shortcut: a chord cutting the right-hand hairpin. It is rough
// (half grip, dust) but a clean run through it gains about a kart length —
// you find it by trying, which is the point. Rendered as pale gravel.
export const SHORTCUT = (() => {
  const a = pointAt(TRACK_LENGTH * 0.205, 40);
  const b = pointAt(TRACK_LENGTH * 0.315, -30);
  return { ax: a.x, ay: a.y, bx: b.x, by: b.y, width: 74 };
})();

export function onShortcut(x, y) {
  const { ax, ay, bx, by, width } = SHORTCUT;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < width / 2;
}

// Item boxes and boost pads, placed by lap fraction so they read on the
// minimap and reward the brave line, not the safe one.
export const ITEM_BOX_SPOTS = [
  [0.045, -44], [0.045, 0], [0.045, 44],
  [0.24, -40], [0.24, 40],
  [0.47, -44], [0.47, 0], [0.47, 44],
  [0.70, -40], [0.70, 40],
  [0.90, -44], [0.90, 0], [0.90, 44],
];
export const BOOST_PAD_SPOTS = [
  [0.13, -30], [0.38, 34], [0.585, -26], [0.80, 30], [0.965, 0],
];

// Deterministic scenery, kept off the road: pines, lanterns, beach houses.
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const SCENERY = (() => {
  const rand = seeded(20261223);
  const items = [];
  let guard = 0;
  while (items.length < 240 && guard++ < 4000) {
    const x = -1150 + rand() * 2300;
    const y = -900 + rand() * 1800;
    let clear = true;
    for (let i = 0; i < POINTS.length; i += 8) {
      if (Math.hypot(POINTS[i][0] - x, POINTS[i][1] - y) < TRACK_WIDTH / 2 + 46) { clear = false; break; }
    }
    if (!clear || onShortcut(x, y)) continue;
    const roll = rand();
    items.push({
      x, y,
      kind: roll < 0.62 ? 'pine' : roll < 0.8 ? 'lantern' : roll < 0.92 ? 'rock' : 'house',
      size: 0.75 + rand() * 0.8,
      hue: rand(),
    });
  }
  return items;
})();

export const WORLD_BOUNDS = { minX: -1250, maxX: 1250, minY: -980, maxY: 980 };
