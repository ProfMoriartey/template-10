// Procedural curtain shaping. Each panel is a plane grid whose vertices are
// recomputed every frame from a handful of parameters: how open it is, how fast
// it is moving, a little wind, and where the pointer is pressing into it.

export const SEG_X = 200;
export const SEG_Y = 60;
const TAU = Math.PI * 2;

export type PanelShape = {
  /** Width of one panel when fully drawn, in world units. */
  span: number;
  height: number;
  /** World y of the heading (top edge). */
  top: number;
  folds: number;
  /** Fold depth when the cloth hangs flat. */
  depth: number;
  /** Fraction of the width the panel stacks back to when fully open. */
  gather: number;
  /** How far the two leading edges cross when closed, so no light leaks through. */
  overlap: number;
  /** How much the hem trails behind the heading when drawn quickly. */
  lag: number;
  /** World size of one texture tile (about 30 cm of real cloth). */
  tile: number;
};

export type Hover = { x: number; y: number; strength: number };

export type PanelFrame = {
  open: number;
  /** Rate of change of `open` per second (smoothed). */
  velocity: number;
  time: number;
  wind: number;
  hover: Hover;
};

export type SceneKind = "intro" | "window";

export function shapeFor(kind: SceneKind, viewW: number, viewH: number): PanelShape {
  const half = viewW / 2;
  const s: PanelShape =
    kind === "intro"
      ? { span: half * 1.04, height: viewH * 1.1, top: viewH * 0.55, folds: Math.max(5, Math.round(half * 1.25)), depth: 0, gather: 0.84, overlap: 0.18, lag: 0.5, tile: 0 }
      : { span: half * 0.97, height: viewH * 0.9, top: viewH * 0.44, folds: Math.max(5, Math.round(half * 1.5)), depth: 0, gather: 0.8, overlap: 0.18, lag: 0.6, tile: 0 };
  s.tile = s.height / 8;
  s.depth = (s.span / s.folds) * (kind === "intro" ? 0.42 : 0.5);
  return s;
}

/**
 * Writes vertex positions for one panel into `out` (a PlaneGeometry position
 * array with SEG_X × SEG_Y segments). side = -1 for the left panel, +1 for the right.
 * u runs from the outer edge (0) to the leading edge (1); v from heading (0) to hem (1).
 * If `shade` is given (RGB per vertex) it receives fold occlusion: the backs of the
 * folds, which light barely reaches, go dark, as do the pleats right under the heading.
 */
export function shapePanel(out: Float32Array, shade: Float32Array | null, side: -1 | 1, s: PanelShape, f: PanelFrame) {
  const { open, velocity, time, wind, hover } = f;
  const gathered = s.span * (1 - s.gather * open);
  const ratio = s.span / gathered;
  const amp = s.depth * (0.45 + 0.55 * Math.min(1, (ratio - 1) / 2.5));
  const hoverR2 = s.height * s.height * 0.018;
  // Deeper folds (more gathered) cast deeper shade.
  const occl = 0.5 + 0.25 * Math.min(1, (ratio - 1) / 2.5);
  let p = 0;
  let c = 0;
  for (let j = 0; j <= SEG_Y; j++) {
    const v = j / SEG_Y;
    const v2 = v * v;
    const y = s.top - v * s.height;
    const heading = 0.82 + 0.18 * Math.min(1, v / 0.05);
    for (let i = 0; i <= SEG_X; i++) {
      const u = i / SEG_X;
      const k = u * s.folds * TAU;
      let x = side * (s.span - u * gathered) - side * s.overlap * u * (1 - open);
      x += -side * velocity * s.lag * v2 * u; // hem trails behind when pulled
      x += -side * open * s.span * 0.05 * v2 * u; // stacked cloth flares at the hem
      x += wind * s.height * 0.004 * Math.sin(time * 1.1 + v * 2 + side) * v2;
      const fold = (Math.sin(k) + 0.22 * Math.sin(2 * k + 1.3)) / 1.22;
      let z = amp * fold * 1.22 * (0.8 + 0.2 * v);
      z += wind * s.height * 0.012 * Math.sin(time * 1.6 + u * 5 + v * 3 + side) * v2;
      if (hover.strength > 0.001) {
        const dx = x - hover.x;
        const dy = y - hover.y;
        z -= hover.strength * s.height * 0.045 * Math.exp(-(dx * dx + dy * dy) / hoverR2);
      }
      out[p++] = x;
      out[p++] = y;
      out[p++] = side > 0 ? z - 0.015 : z;
      if (shade) {
        const lit = (1 - occl + occl * Math.pow((fold + 1) / 2, 0.8)) * heading;
        shade[c++] = lit;
        shade[c++] = lit;
        shade[c++] = lit;
      }
    }
  }
}

export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
