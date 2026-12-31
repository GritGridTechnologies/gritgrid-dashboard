/**
 * GritGrid brand mark artwork — single source of truth for the geometric
 * orange/blue globe "G" logo. The React component (components/brand) and the
 * asset generator (scripts/generate-brand-assets.mjs) both render from this
 * geometry so every surface stays identical.
 *
 * Coordinates live in a 256×256 box with the globe centred at (128, 128).
 * The left half is brand navy, the right half brand orange; the centre axis
 * belongs to the orange half, as in the owner-supplied mark.
 */

export const BRAND = {
  navy: "#105C87",
  orange: "#E8621A",
  canvas: "#100D19",
  tileBg: "#151020",
  tileInner: "#1C1729",
  tileBorder: "#382C4D",
  ink: "#F6F2FC",
  muted: "#A69BB8",
} as const;

export const MARK_BOX = 256;
export const TILE = {
  box: 256,
  radius: 56,
  innerInset: 9,
  innerRadius: 47,
  border: 3,
  markScale: 0.76,
  markScaleCompact: 0.84,
  maskableScale: 0.62,
  appleScale: 0.72,
} as const;

export type MarkDetail = "full" | "simple";
export type Side = "navy" | "orange";

export interface MarkStroke {
  d: string;
  color: string;
  width: number;
  cap: "round" | "butt";
  join: "round" | "miter";
}

export interface MarkDot {
  cx: number;
  cy: number;
  r: number;
  color: string;
}

export interface MarkArt {
  mesh: MarkStroke[];
  dots: MarkDot[];
  ring: MarkStroke[];
  glyph: MarkStroke[];
}

const RAD = Math.PI / 180;
const C = MARK_BOX / 2;
const R = 100;

const RING_W = 16.6;
const GLYPH_W = 15.2;
const GRID_W = 4;
const DIAG_W = 2.8;
const DOT_R = 3.4;
const RING_GAP = 2.2;

/** Wireframe grid, expressed in globe radii from the centre. */
const GRID_U = [-0.7, -0.36, 0, 0.36, 0.7];
const GRID_V = [-0.64, -0.31, 0, 0.31, 0.64];

type Pt = [number, number];

const round2 = (v: number) => Math.round(v * 100) / 100;
const color = (side: Side) => (side === "navy" ? BRAND.navy : BRAND.orange);
const sideOf = (x: number): Side => (x < C ? "navy" : "orange");

/** Point in globe-radius units (u right, v down) to the 256 box. */
function globePt(u: number, v: number): Pt {
  return [C + u * R, C + v * R];
}

function seg(a: Pt, b: Pt): string {
  return `M${round2(a[0])} ${round2(a[1])}L${round2(b[0])} ${round2(b[1])}`;
}

/** Splits a segment at the globe's vertical axis so each half takes its own brand colour. */
function splitAtAxis(a: Pt, b: Pt): { side: Side; a: Pt; b: Pt }[] {
  const ax = a[0] - C;
  const bx = b[0] - C;
  if (ax === 0 && bx === 0) return [{ side: "orange", a, b }];
  if (ax * bx >= 0) return [{ side: sideOf((a[0] + b[0]) / 2), a, b }];
  const t = (C - a[0]) / (b[0] - a[0]);
  const m: Pt = [C, a[1] + (b[1] - a[1]) * t];
  return [
    { side: sideOf(a[0]), a, b: m },
    { side: sideOf(b[0]), a: m, b },
  ];
}

function addSegment(a: Pt, b: Pt, width: number, out: MarkStroke[]) {
  for (const part of splitAtAxis(a, b)) {
    if (Math.hypot(part.b[0] - part.a[0], part.b[1] - part.a[1]) < 0.7) continue;
    out.push({ d: seg(part.a, part.b), color: color(part.side), width, cap: "round", join: "round" });
  }
}

function buildMesh(): MarkStroke[] {
  const grid: MarkStroke[] = [];
  const brace: MarkStroke[] = [];

  // Latitude chords span the full globe width and tuck under the outer ring.
  for (const v of GRID_V) {
    const half = Math.sqrt(1 - v * v);
    addSegment(globePt(-half, v), globePt(half, v), GRID_W, grid);
  }

  // Off-centre verticals stop at the outer latitude lines.
  const top = GRID_V[0];
  const bottom = GRID_V[GRID_V.length - 1];
  for (const u of GRID_U) {
    if (u === 0) continue;
    addSegment(globePt(u, top), globePt(u, bottom), GRID_W, grid);
  }

  // Cross-bracing in the outer bands, single braces in the equatorial bands.
  for (let i = 0; i < GRID_U.length - 1; i++) {
    const u0 = GRID_U[i];
    const u1 = GRID_U[i + 1];
    addSegment(globePt(u0, -0.64), globePt(u1, -0.31), DIAG_W, brace);
    addSegment(globePt(u1, -0.64), globePt(u0, -0.31), DIAG_W, brace);
    addSegment(globePt(u0, 0), globePt(u1, -0.31), DIAG_W, brace);
    addSegment(globePt(u0, 0), globePt(u1, 0.31), DIAG_W, brace);
    addSegment(globePt(u0, 0.31), globePt(u1, 0.64), DIAG_W, brace);
    addSegment(globePt(u1, 0.31), globePt(u0, 0.64), DIAG_W, brace);
  }

  // Polar caps: triangles fanning out from the top and bottom of the ring.
  for (const u of GRID_U) {
    addSegment(globePt(0, -1), globePt(u, top), DIAG_W, brace);
    addSegment(globePt(0, 1), globePt(u, bottom), DIAG_W, brace);
  }

  // Central orange axis last so it reads cleanly over the navy half.
  const axis: MarkStroke = {
    d: seg(globePt(0, top), globePt(0, bottom)),
    color: color("orange"),
    width: GRID_W,
    cap: "round",
    join: "round",
  };

  return [...grid, ...brace, axis];
}

function buildDots(): MarkDot[] {
  const dots: MarkDot[] = [];
  for (const v of GRID_V) {
    for (const u of GRID_U) {
      const [x, y] = globePt(u, v);
      dots.push({ cx: round2(x), cy: round2(y), r: DOT_R, color: color(sideOf(x)) });
    }
  }
  return dots;
}

function arcStroke(fromDeg: number, toDeg: number, side: Side): MarkStroke {
  const p0: Pt = [C + R * Math.cos(fromDeg * RAD), C + R * Math.sin(fromDeg * RAD)];
  const p1: Pt = [C + R * Math.cos(toDeg * RAD), C + R * Math.sin(toDeg * RAD)];
  return {
    d: `M${round2(p0[0])} ${round2(p0[1])}A${R} ${R} 0 0 1 ${round2(p1[0])} ${round2(p1[1])}`,
    color: color(side),
    width: RING_W,
    cap: "round",
    join: "round",
  };
}

function buildRing(): MarkStroke[] {
  return [
    arcStroke(90 + RING_GAP, 270 - RING_GAP, "navy"),
    arcStroke(270 + RING_GAP, 450 - RING_GAP, "orange"),
  ];
}

function buildGlyph(): MarkStroke[] {
  const path = (pts: [number, number][]) =>
    pts.map(([u, v], i) => `${i === 0 ? "M" : "L"}${round2(C + u * R)} ${round2(C + v * R)}`).join("");

  const navy = { color: BRAND.navy, width: GLYPH_W, cap: "round" as const, join: "round" as const };
  const orange = { color: BRAND.orange, width: GLYPH_W, cap: "round" as const, join: "round" as const };

  const crown = path([
    [0.03, -0.63],
    [0.39, -0.31],
  ]);
  const bar = path([
    [-0.06, 0],
    [0.77, 0],
    [-0.145, 0.965],
  ]);
  const chevron = path([
    [0.174, -0.985],
    [-0.7, 0],
    [-0.155, 0.65],
  ]);

  // The orange chevron is painted last so it passes over the navy Z cleanly.
  return [
    { d: crown, ...navy },
    { d: bar, ...navy },
    { d: chevron, ...orange },
  ];
}

let cache: Record<MarkDetail, MarkArt> | null = null;

export function getMarkArt(detail: MarkDetail = "full"): MarkArt {
  if (!cache) {
    const full: MarkArt = {
      mesh: buildMesh(),
      dots: buildDots(),
      ring: buildRing(),
      glyph: buildGlyph(),
    };
    cache = {
      full,
      simple: { mesh: [], dots: [], ring: full.ring, glyph: full.glyph },
    };
  }
  return cache[detail];
}
