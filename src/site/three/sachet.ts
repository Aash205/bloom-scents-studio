import * as THREE from "three";

/* Builds a wax sachet out of the brand's own photographed flowers. */

import { flowerUrl } from "../flowers";
import { HEART, HOLE } from "../design";

export { HOLE };

export type ShapeId = "tablet" | "capsule" | "hexagon" | "oval" | "star" | "ring" | "round" | "heart";
export type Flower = { id: string; x: number; y: number; h: number; r?: number };
export type SachetSpec = { shape: ShapeId; wax: string; swirl?: string; flowers: Flower[] };

export const DEPTH = 0.2;
const BEVEL = 0.035;

const loader = new THREE.TextureLoader();
const textures = new Map<string, THREE.Texture>();
export const flowerTexture = (id: string) => {
  let t = textures.get(id);
  if (!t) {
    t = loader.load(flowerUrl(id));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    textures.set(id, t);
  }
  return t;
};

function roundedPolygon(points: [number, number][], radius: number) {
  const s = new THREE.Shape();
  const n = points.length;
  points.forEach((p, i) => {
    const cur = new THREE.Vector2(...p);
    const a = new THREE.Vector2(...points[(i + n - 1) % n]).sub(cur).setLength(radius).add(cur);
    const b = new THREE.Vector2(...points[(i + 1) % n]).sub(cur).setLength(radius).add(cur);
    if (i === 0) s.moveTo(a.x, a.y);
    else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(cur.x, cur.y, b.x, b.y);
  });
  s.closePath();
  return s;
}

export function outline(shape: ShapeId) {
  let s: THREE.Shape;
  if (shape === "tablet") s = roundedPolygon([[-0.5, 1], [-0.5, -1], [0.5, -1], [0.5, 1]], 0.09);
  else if (shape === "capsule") s = roundedPolygon([[-0.52, 1], [-0.52, -1], [0.52, -1], [0.52, 1]], 0.5);
  else if (shape === "hexagon") s = roundedPolygon([[0, 1.05], [-0.58, 0.66], [-0.58, -0.66], [0, -1.05], [0.58, -0.66], [0.58, 0.66]], 0.06);
  else if (shape === "star") {
    const pts: [number, number][] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.55 : 1.05;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    s = roundedPolygon(pts, 0.12);
  } else if (shape === "heart") s = new THREE.Shape(HEART.map((p) => new THREE.Vector2(...p)));
  else {
    s = new THREE.Shape();
    if (shape === "oval") s.absellipse(0, 0, 0.7, 0.95, 0, Math.PI * 2, false, 0);
    else if (shape === "round") s.absarc(0, 0, 0.92, 0, Math.PI * 2, false);
    else {
      s.absarc(0, 0, 0.92, 0, Math.PI * 2, false);
      s.holes.push(new THREE.Path().absarc(0, 0, 0.42, 0, Math.PI * 2, true));
    }
  }
  s.holes.push(new THREE.Path().absarc(0, HOLE[shape], 0.06, 0, Math.PI * 2, true));
  return s;
}

const geometryCache = new Map<ShapeId, THREE.BufferGeometry>();
export function waxGeometry(shape: ShapeId) {
  let g = geometryCache.get(shape);
  if (!g) {
    g = new THREE.ExtrudeGeometry(outline(shape), {
      depth: DEPTH - BEVEL * 2,
      bevelSize: BEVEL,
      bevelThickness: BEVEL,
      bevelOffset: -BEVEL,
      bevelSegments: 5,
      curveSegments: 40,
    });
    g.translate(0, 0, -DEPTH / 2 + BEVEL);
    geometryCache.set(shape, g);
  }
  return g;
}

/** Soft mottling so the wax does not look like plastic. */
let mottle: THREE.CanvasTexture | undefined;
function waxBump() {
  if (mottle) return mottle;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#808080";
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const r = 6 + Math.random() * 26;
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const v = Math.random() > 0.5 ? 255 : 0;
    g.addColorStop(0, `rgba(${v},${v},${v},.09)`);
    g.addColorStop(1, `rgba(${v},${v},${v},0)`);
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  mottle = new THREE.CanvasTexture(c);
  mottle.wrapS = mottle.wrapT = THREE.RepeatWrapping;
  mottle.repeat.set(0.6, 0.6);
  return mottle;
}

/** Two waxes poured together: soft ribbons of the second colour. */
function marble(color: string, swirl: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = color;
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = swirl;
  x.lineCap = "round";
  x.filter = "blur(9px)";
  for (let i = 0; i < 15; i++) {
    const y = i * 40 - 30;
    x.globalAlpha = 0.24 + ((i * 7) % 5) * 0.11;
    x.lineWidth = 7 + ((i * 11) % 7) * 6;
    x.beginPath();
    for (let k = 0; k <= 32; k++) x.lineTo(k * 16, y + Math.sin(k * 0.34 + i * 1.7) * 34 + Math.sin(k * 0.13 + i) * 46);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.46, 0.46);
  t.offset.set(0.5, 0.5);
  return t;
}

export function waxMaterial(color: string, swirl?: string) {
  const c = new THREE.Color(color);
  return new THREE.MeshPhysicalMaterial({
    color: swirl ? "#ffffff" : c,
    map: swirl ? marble(color, swirl) : null,
    roughness: 0.48,
    clearcoat: 0.18,
    clearcoatRoughness: 0.5,
    bumpMap: waxBump(),
    bumpScale: 0.9,
    // Light travels a little way into wax; a faint self-glow stands in for that.
    emissive: c.clone().multiplyScalar(0.9),
    emissiveIntensity: 0.07,
  });
}

export function flowerMesh(id: string) {
  const tex = flowerTexture(id);
  const g = new THREE.PlaneGeometry(1, 1, 14, 14);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const d = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)) * 2);
    pos.setZ(i, 0.07 * (1 - d * d));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.25, roughness: 0.8, bumpMap: tex, bumpScale: 1.4, side: THREE.DoubleSide }),
  );
  m.castShadow = true;
  return m;
}
/** Width divided by height of a flower picture, once it has loaded. */
export const flowerRatio = (id: string) => {
  const img = flowerTexture(id).image as { width: number; height: number } | undefined;
  return img?.width ? img.width / img.height : 1;
};

export function pearlMesh() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 28, 20),
    new THREE.MeshPhysicalMaterial({ color: "#f6ebe2", roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 1, sheenColor: new THREE.Color("#ffd9e2") }),
  );
  m.castShadow = true;
  return m;
}

/** White letter beads, one unit tall, centred in a row. */
export function wordMesh(text: string) {
  const group = new THREE.Group();
  const chars = [...text.toUpperCase()];
  chars.forEach((ch, i) => {
    if (ch === " ") return;
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fffdf9";
    x.fillRect(0, 0, 96, 96);
    x.fillStyle = "#2b2220";
    x.font = "600 64px sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(ch, 48, 53);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const side = new THREE.MeshStandardMaterial({ color: "#fffdf9", roughness: 0.4 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.42, 28), [side, new THREE.MeshStandardMaterial({ map, roughness: 0.4 }), side]);
    b.castShadow = true;
    b.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    b.position.x = i - (chars.length - 1) / 2;
    group.add(b);
  });
  return group;
}

class Strand extends THREE.Curve<THREE.Vector3> {
  constructor(private from: THREE.Vector3, private to: THREE.Vector3, private phase: number, private bow: number) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    target.lerpVectors(this.from, this.to, t);
    target.x += Math.sin(t * Math.PI) * this.bow;
    const a = t * this.from.distanceTo(this.to) * 26 + this.phase;
    target.x += Math.cos(a) * 0.012;
    target.z += Math.sin(a) * 0.012;
    return target;
  }
}

/** Jute loop: two twisted cords, one in front of the wax and one behind. */
export function twine(length: number, color = "#a88a66") {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1 });
  const top = new THREE.Vector3(0, length, 0);
  for (const side of [1, -1]) {
    const z = side * (DEPTH / 2 + 0.02);
    for (const phase of [0, Math.PI]) {
      const curve = new Strand(new THREE.Vector3(0, 0.045, z), top, phase, side * 0.045);
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.round(length * 44), 0.0135, 5), mat);
      m.castShadow = true;
      g.add(m);
    }
  }
  const through = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, DEPTH + 0.06, 8), mat);
  through.rotation.x = Math.PI / 2;
  through.position.y = 0.035;
  g.add(through);
  return g;
}

/** The returned group's origin is the string hole, so it swings naturally. */
export function buildSachet(spec: SachetSpec, rope: number) {
  const root = new THREE.Group();
  const drop = -HOLE[spec.shape];

  const wax = new THREE.Mesh(waxGeometry(spec.shape), waxMaterial(spec.wax, spec.swirl));
  wax.position.y = drop;
  wax.castShadow = wax.receiveShadow = true;

  const flowers = new THREE.Group();
  flowers.position.y = drop;
  spec.flowers.forEach((f, i) => {
    const m = flowerMesh(f.id);
    m.onBeforeRender = () => m.scale.set(f.h * flowerRatio(f.id), f.h, 1);
    m.scale.setScalar(f.h);
    m.rotation.z = f.r ?? 0;
    m.position.set(f.x, f.y, DEPTH / 2 + 0.006 + i * 0.012);
    m.renderOrder = i + 1;
    flowers.add(m);
  });

  const cord = twine(rope);
  root.add(wax, flowers, cord);
  return { root, wax, flowers, cord };
}

/** Frees everything except textures and wax shapes, which are shared. */
export function disposeTree(o: THREE.Object3D) {
  const shared = new Set(geometryCache.values());
  o.traverse((n) => {
    if (!(n instanceof THREE.Mesh)) return;
    if (!shared.has(n.geometry)) n.geometry.dispose();
    (Array.isArray(n.material) ? n.material : [n.material]).forEach((m) => {
      if (m.map instanceof THREE.CanvasTexture) m.map.dispose();
      m.dispose();
    });
  });
}
