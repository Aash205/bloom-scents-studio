import { FLOWERS } from "./flowers";
import type { ShapeId } from "./three/sachet";

/* A custom sachet: its data, its rules, and the short code used in share links.
   Coordinates are measured from the middle of the wax; a sachet is about 2 tall. */

export type Piece = { id: number; kind: "flower" | "pearl" | "word"; ref: string; x: number; y: number; s: number; r: number };
export type Design = { shape: ShapeId; wax: string; pieces: Piece[] };

export const SHAPES: { id: ShapeId; name: string; d: string }[] = [
  { id: "capsule", name: "Capsule", d: "M7 8a5 5 0 0 1 10 0v8a5 5 0 0 1-10 0z" },
  { id: "tablet", name: "Tablet", d: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" },
  { id: "oval", name: "Oval", d: "M12 3c3.800 0 6.500 4 6.500 9s-2.700 9-6.500 9-6.500-4-6.500-9S8.200 3 12 3z" },
  { id: "hexagon", name: "Hexagon", d: "M12 2.500l5.500 4v11l-5.500 4-5.500-4v-11z" },
  { id: "star", name: "Star", d: "M12 3l2.700 6 6.500.700-4.900 4.300 1.400 6.500L12 17.200l-5.700 3.300L7.700 14 2.800 9.700l6.500-.700z" },
  { id: "ring", name: "Ring", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" },
  { id: "round", name: "Round", d: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" },
  { id: "heart", name: "Heart", d: "M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2C21.500 12 19 15.500 12 21z" },
];
/** `swirl` marbles a second colour through the wax. Add new ones at the end: share links use the position. */
export const WAXES: { name: string; hex: string; swirl?: string }[] = [
  { name: "Ivory", hex: "#f5ecdd" },
  { name: "Blush", hex: "#e8c9c0" },
  { name: "Sage", hex: "#cfd5c0" },
  { name: "Butter", hex: "#f3dda2" },
  { name: "Dusty blue", hex: "#bccdd6" },
  { name: "Lilac", hex: "#d3c6da" },
  { name: "Deep red", hex: "#a5343a" },
  { name: "Coral", hex: "#ee8f79" },
  { name: "Matcha", hex: "#a9b777" },
  { name: "Coffee", hex: "#8b6248" },
  { name: "Sea swirl", hex: "#eef0ea", swirl: "#5fa3cf" },
  { name: "Rose swirl", hex: "#f7ebe3", swirl: "#dc8fa0" },
  { name: "Matcha swirl", hex: "#f3efdd", swirl: "#9cb062" },
  { name: "Mocha swirl", hex: "#f0e2cf", swirl: "#94694b" },
];
export const MAX_PIECES = 20;
/** Distance of the string hole above the middle of each shape. */
export const HOLE: Record<ShapeId, number> = { tablet: 0.82, capsule: 0.8, hexagon: 0.8, oval: 0.74, star: 0.7, ring: 0.7, round: 0.76, heart: 0.24 };

/** The heart's edge, from the bottom point round: evenly spaced, with the tip and the dip softened as poured wax would be. */
export const HEART = (() => {
  const raw = Array.from({ length: 721 }, (_, i): [number, number] => {
    const t = Math.PI + (i / 720) * Math.PI * 2;
    return [Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15.5 + 0.12];
  });
  const far = [0];
  for (let i = 1; i < raw.length; i++) far.push(far[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  let p = Array.from({ length: 120 }, (_, i) => raw[far.findIndex((d) => d >= (i / 120) * far[720])]);
  for (let k = 0; k < 9; k++) p = p.map(([x, y], i) => [0, 1].map((j) => [x, y][j] / 2 + (p[(i + 1) % 120][j] + p[(i + 119) % 120][j]) / 4) as [number, number]);
  return p;
})();

export const SIZE = { min: 0.07, max: 1.3 };

/** True when a point is on the wax: clear of the edge, the ring's middle and the string hole. */
export function inside(shape: ShapeId, x: number, y: number) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (Math.hypot(x, y - HOLE[shape]) < 0.13) return false;
  switch (shape) {
    case "tablet": return ax < 0.46 && ay < 0.95;
    case "capsule": return ax < 0.47 && (ay < 0.5 || Math.hypot(x, ay - 0.5) < 0.47);
    case "oval": return (x / 0.64) ** 2 + (y / 0.89) ** 2 < 1;
    case "hexagon": return ax < 0.53 && ay < 0.98 - ax * 0.67;
    case "ring": { const d = Math.hypot(x, y); return d > 0.47 && d < 0.87; }
    case "round": return Math.hypot(x, y) < 0.87;
    case "heart": {
      let on = false;
      HEART.forEach(([ax, ay], i) => {
        const [bx, by] = HEART[(i + 1) % HEART.length].map((v) => v * 0.94);
        [ax, ay] = [ax * 0.94, ay * 0.94];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on;
      });
      return on;
    }
    case "star": {
      // Distance to the star's edge in the direction of the point
      const step = Math.PI / 5;
      let a = (Math.atan2(y, x) - Math.PI / 2) % (2 * step);
      if (a < 0) a += 2 * step;
      if (a > step) a = 2 * step - a;
      const R = 0.97;
      const q = 0.5;
      const edge = (R * q * Math.sin(step)) / (q * Math.sin(step - a) + R * Math.sin(a));
      return Math.hypot(x, y) < edge;
    }
  }
}

/** Nearest allowed spot, for pieces left outside after the shape changes. */
export function pullIn(shape: ShapeId, x: number, y: number) {
  if (inside(shape, x, y)) return { x, y };
  let best = { x: 0, y: -0.3 };
  let near = Infinity;
  for (let i = -20; i <= 20; i++)
    for (let j = -20; j <= 20; j++) {
      const p = { x: i / 20, y: j / 20 };
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < near && inside(shape, p.x, p.y)) [best, near] = [p, d];
    }
  return best;
}

let nextId = 1;
export const piece = (kind: Piece["kind"], ref: string, x: number, y: number, s: number, r = 0): Piece => ({ id: nextId++, kind, ref, x, y, s, r });

const f = (ref: string, x: number, y: number, s: number, r = 0) => piece("flower", ref, x, y, s, r);

/* What stands behind the freshener: the wall's light and dark, and the pieces lying around it. */
export type BackId = "wine" | "cocoa" | "leaf" | "sea" | "honey";
export const BACKS: { id: BackId; name: string; from: string; to: string; bits: string[] }[] = [
  { id: "wine", name: "Wine", from: "#8a3145", to: "#3a0f1b", bits: ["pressed-rose", "petal-pink", "strawflower-pink", "petal-blush"] },
  { id: "cocoa", name: "Cocoa", from: "#7a4a30", to: "#2b160d", bits: ["coffee-beans", "star-anise", "coffee-bean", "cinnamon"] },
  { id: "leaf", name: "Leaf", from: "#6d7a45", to: "#262d15", bits: ["fern", "chamomile", "leaf-green", "chamomile"] },
  { id: "sea", name: "Sea", from: "#4a8290", to: "#13323b", bits: ["scallop", "starfish", "conch", "cockle-peach"] },
  { id: "honey", name: "Honey", from: "#dd9a55", to: "#93491f", bits: ["orange-slice", "daisy-yellow", "lemon-slice", "bloom-yellow"] },
];

/** Finished ideas to start from. Pictures of them are drawn by Mini.tsx. */
export type Look = { name: string; shape: ShapeId; wax: string; scent: string; back: BackId; make: () => Piece[] };
const wax = (name: string) => WAXES.find((w) => w.name === name)!.hex;
export const LOOKS: Look[] = [
  { name: "Coffee house", shape: "capsule", wax: wax("Ivory"), scent: "Vanilla", back: "cocoa", make: () => [f("coffee-beans", 0, -0.5, 0.66), f("coffee-bean", -0.24, 0, 0.21, 0.6), f("coffee-bean", 0.17, 0.05, 0.19, -0.7), f("star-anise", 0.02, 0.34, 0.34, 0.2)] },
  { name: "Matcha", shape: "tablet", wax: wax("Matcha swirl"), scent: "Green tea matcha", back: "leaf", make: () => [f("matcha", 0.02, -0.58, 0.44), f("leaf-green", 0.1, -0.12, 0.36, 0.3), f("chamomile", -0.12, 0.26, 0.38), f("chamomile", 0.18, -0.48, 0.26)] },
  { name: "Seashore", shape: "oval", wax: wax("Sea swirl"), scent: "Sea salt", back: "sea", make: () => [f("starfish", -0.2, 0.2, 0.46, 0.25), f("scallop", 0.2, -0.12, 0.34, -0.2), f("cockle-peach", -0.22, -0.36, 0.26, 0.2), f("pearl-cluster", 0.12, -0.56, 0.26)] },
  { name: "Garden", shape: "hexagon", wax: wax("Ivory"), scent: "Lavender", back: "wine", make: () => [f("fern", -0.16, 0.2, 0.62, 0.25), f("hydrangea-purple", 0.08, -0.08, 0.42), f("daisy-yellow", -0.1, -0.5, 0.46), f("chamomile", 0.26, -0.4, 0.27)] },
  { name: "Rose and gold", shape: "heart", wax: wax("Blush"), scent: "Rose", back: "wine", make: () => [f("gold-leaf", 0.3, -0.12, 0.44), f("pressed-rose", -0.08, -0.22, 0.62), f("petal-pink", -0.56, 0.3, 0.26, 0.5), f("petal-blush", 0.54, 0.34, 0.26, -0.4)] },
  { name: "Orange and spice", shape: "round", wax: wax("Ivory"), scent: "Orange", back: "honey", make: () => [f("orange-slice", -0.22, -0.02, 0.68), f("star-anise", 0.42, 0.18, 0.4), f("cinnamon", 0.18, -0.52, 0.1, 0.35), f("clove", 0.44, -0.2, 0.13, 0.9)] },
  { name: "Daisy ring", shape: "ring", wax: wax("Butter"), scent: "Jasmine", back: "leaf", make: () => [0, 1, 2, 3, 4].map((i) => ((a) => f(i % 2 ? "daisy-yellow" : "chamomile", Math.cos(a) * 0.67, Math.sin(a) * 0.67, i % 2 ? 0.34 : 0.32, i))(-Math.PI / 2 + (i - 2) * 0.82)) },
  { name: "New baby", shape: "tablet", wax: wax("Dusty blue"), scent: "Vanilla", back: "sea", make: () => [f("booties-blue", 0, 0.24, 0.4), f("chamomile", -0.18, -0.28, 0.3), f("pearl-cluster", 0.16, -0.36, 0.26), f("chamomile", 0, -0.66, 0.26)] },
  { name: "Card night", shape: "capsule", wax: wax("Ivory"), scent: "Sandalwood", back: "honey", make: () => [f("diamond", 0.15, 0.34, 0.36), f("spade", -0.16, 0.1, 0.38, 0.2), f("heart", 0.15, -0.18, 0.36, -0.15), f("club", -0.08, -0.56, 0.42)] },
];

/** The shape's outline for an SVG, in the same units as the pieces but with y pointing down. */
export function shapePath(shape: ShapeId) {
  const box = (w: number, r: number) => `M${-w + r} -1H${w - r}A${r} ${r} 0 0 1 ${w} ${-1 + r}V${1 - r}A${r} ${r} 0 0 1 ${w - r} 1H${-w + r}A${r} ${r} 0 0 1 ${-w} ${1 - r}V${-1 + r}A${r} ${r} 0 0 1 ${-w + r} -1Z`;
  const round = (rx: number, ry: number) => `M0 ${-ry}A${rx} ${ry} 0 1 1 0 ${ry}A${rx} ${ry} 0 1 1 0 ${-ry}Z`;
  const poly = (p: [number, number][]) => `M${p.map(([x, y]) => `${x.toFixed(3)} ${(-y).toFixed(3)}`).join("L")}Z`;
  switch (shape) {
    case "capsule": return box(0.52, 0.5);
    case "tablet": return box(0.5, 0.09);
    case "oval": return round(0.7, 0.95);
    case "round": return round(0.92, 0.92);
    case "ring": return round(0.92, 0.92) + round(0.42, 0.42);
    case "heart": return poly(HEART);
    case "hexagon": return poly([[0, 1.05], [-0.58, 0.66], [-0.58, -0.66], [0, -1.05], [0.58, -0.66], [0.58, 0.66]]);
    case "star": return poly(Array.from({ length: 10 }, (_, i) => [Math.cos(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.55 : 1.05), Math.sin(Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.55 : 1.05)]));
  }
}

/** The emptiest place on the wax, for a piece that was tapped rather than dragged. */
export function freeSpot(d: Design, s: number) {
  let best = { x: 0, y: -0.3 };
  let most = -Infinity;
  for (let i = -8; i <= 8; i++)
    for (let j = -9; j <= 7; j++) {
      const [x, y] = [i / 10, j / 10];
      if (!inside(d.shape, x, y) || !inside(d.shape, x + s * 0.3, y) || !inside(d.shape, x - s * 0.3, y) || !inside(d.shape, x, y - s * 0.3)) continue;
      const room = Math.min(0.8, ...d.pieces.map((p) => Math.hypot(p.x - x, p.y - y) - p.s * 0.45)) - Math.abs(x) * 0.12 - Math.abs(y + 0.15) * 0.08;
      if (room > most) [best, most] = [{ x, y }, room];
    }
  return best;
}

/* ---------- Share links ---------- */

const KINDS = ["flower", "pearl", "word"] as const;
const n2 = (v: number) => Math.round(v * 100);

export const encode = (d: Design) =>
  btoa(JSON.stringify([d.shape, WAXES.findIndex((w) => w.hex === d.wax), d.pieces.map((p) => [KINDS.indexOf(p.kind), p.kind === "flower" ? FLOWERS.findIndex((f) => f.id === p.ref) : p.kind === "word" ? p.ref : 0, n2(p.x), n2(p.y), n2(p.s), n2(p.r)])]))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** Reads a share link. Returns null for anything that is not a valid design. */
export function decode(code: string): Design | null {
  try {
    const [shape, wax, list] = JSON.parse(atob(code.replace(/-/g, "+").replace(/_/g, "/")));
    if (!SHAPES.some((s) => s.id === shape) || !WAXES[wax] || !Array.isArray(list)) return null;
    const pieces: Piece[] = [];
    for (const [k, ref, x, y, s, r] of list.slice(0, MAX_PIECES)) {
      if (![x, y, s, r].every(Number.isFinite)) return null;
      const kind = KINDS[k];
      const name = kind === "flower" ? FLOWERS[ref]?.id : kind === "word" ? cleanWord(String(ref)) : kind && "pearl";
      if (!name) return null;
      const at = pullIn(shape, x / 100, y / 100);
      pieces.push(piece(kind, name, at.x, at.y, Math.min(SIZE.max, Math.max(SIZE.min, s / 100)), r / 100));
    }
    return { shape, wax: WAXES[wax].hex, pieces };
  } catch {
    return null;
  }
}

export const cleanWord = (t: string) => t.replace(/[^a-z0-9& ]/gi, "").toUpperCase().slice(0, 8).trim();
export const pieceName = (p: Piece) => (p.kind === "flower" ? FLOWERS.find((f) => f.id === p.ref)!.name : p.kind === "pearl" ? "Pearl" : `Letters ${p.ref}`);

/** "Pink strawflower, 5 pearls, letters BHAI" */
export function describe(pieces: Piece[]) {
  const count = new Map<string, number>();
  pieces.forEach((p) => count.set(pieceName(p), (count.get(pieceName(p)) ?? 0) + 1));
  return [...count].map(([n, c]) => (c > 1 ? `${c} × ${n}` : n)).join(", ") || "plain wax";
}
