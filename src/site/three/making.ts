import * as THREE from "three";
import { buildJar, flameMesh } from "./candles";
import { buildSachet, DEPTH, disposeTree, HOLE, outline } from "./sachet";
// Surfaces from Poly Haven (CC0): oak_veneer_01, dark_wood, painted_plaster_wall
import oak from "./surfaces/oak.webp";
import plasterUrl from "./surfaces/plaster.webp";
import rosewood from "./surfaces/rosewood.webp";

/* A candle and a wax freshener being made side by side, on one clock from 0 to 1.
   The two follow the same steps: set out, pour, decorate, finish. */

const { damp, clamp, lerp, smoothstep, degToRad } = THREE.MathUtils;
const ease = (v: number, a: number, b: number) => smoothstep(clamp((v - a) / (b - a), 0, 1), 0, 1);

export type Making = { set: (at: number) => void; destroy: () => void };

const radial = (rgb: string, a: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i < 12; i++) g.addColorStop(i / 11, `rgba(${rgb},${(a * Math.pow(1 - i / 11, 2.2)).toFixed(4)})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** The room behind each one: a plaster wall with an arched niche in it, and a wooden table. */
type Wall = { wall: string; niche: string; sun: string; dark: string; wood: string; tone: string; turn: number };
const WALLS: Wall[] = [
  { wall: "#e9ab62", niche: "#d38a40", sun: "255,226,170", dark: "92,38,10", wood: oak, tone: "#c9a07c", turn: Math.PI / 2 },
  { wall: "#7a2a3e", niche: "#a24a37", sun: "255,176,130", dark: "30,4,12", wood: rosewood, tone: "#a8706a", turn: 0 },
];
const BACK = -2.3;
const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

function paint(c: HTMLCanvasElement, w: number, h: number, k: Wall, box: { x: number; w: number; floor: number; top: number }, grain: HTMLImageElement) {
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  const mid = box.x + box.w / 2, tall = box.floor - box.top, rad = Math.min(box.w * 0.43, tall * 0.64);
  const arch = (r: number, dx = 0) => {
    const y = Math.max(box.floor - tall * 1.02 + rad, r + 6);
    x.moveTo(mid - r + dx, box.floor + 4);
    x.lineTo(mid - r + dx, y);
    x.arc(mid + dx, y, r, Math.PI, 0);
    x.lineTo(mid + r + dx, box.floor + 4);
    x.closePath();
  };
  /** Plaster: the flat colour, with the brushed surface of the real wall in it. */
  const plaster = (colour: string, strength: number) => {
    x.fillStyle = colour;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "soft-light";
    x.globalAlpha = strength;
    const s = Math.max(w, h) * 0.8;
    for (let i = 0; i < w; i += s) for (let j = 0; j < h; j += s) x.drawImage(grain, i, j, s + 1, s + 1);
    x.globalCompositeOperation = "source-over";
    x.globalAlpha = 1;
  };
  const soft = (blur: number, colour: string, dx: number, dy: number) => {
    x.shadowBlur = blur;
    x.shadowColor = colour;
    // Shapes are drawn far outside the canvas, so only their soft shadow lands on it
    x.shadowOffsetX = dx + w * 4;
    x.shadowOffsetY = dy;
  };
  plaster(k.wall, 1);
  // Daylight falls from the left and fades across the wall
  const day = x.createRadialGradient(w * 0.12, 0, 0, w * 0.12, 0, Math.hypot(w, h) * 0.85);
  day.addColorStop(0, `rgba(${k.sun},.42)`);
  day.addColorStop(0.5, `rgba(${k.sun},.08)`);
  day.addColorStop(1, `rgba(${k.dark},.42)`);
  x.fillStyle = day;
  x.fillRect(0, 0, w, h);
  // The rim of the niche catches the light on its right side
  x.save();
  soft(rad * 0.05, `rgba(${k.sun},.75)`, rad * 0.025, rad * 0.02);
  x.beginPath();
  arch(rad, -w * 4);
  x.fill();
  x.restore();
  // Inside the niche
  x.save();
  x.beginPath();
  arch(rad);
  x.clip();
  plaster(k.niche, 1);
  const deep = x.createLinearGradient(mid - rad, 0, mid + rad, 0);
  deep.addColorStop(0, `rgba(${k.dark},.5)`);
  deep.addColorStop(0.45, `rgba(${k.dark},.1)`);
  deep.addColorStop(1, `rgba(${k.sun},.3)`);
  x.fillStyle = deep;
  x.fillRect(0, 0, w, h);
  // The left edge and the top throw a shadow inwards
  for (const [b, o, d] of [[0.1, 0.55, 0.07], [0.42, 0.5, 0.2]]) {
    soft(rad * b, `rgba(${k.dark},${o})`, rad * d, rad * d * 0.8);
    x.beginPath();
    x.rect(-w * 5, -h, w * 3, h * 3);
    arch(rad, -w * 4);
    x.fill("evenodd");
  }
  x.restore();
  // Window light: two slanted panes, very soft
  x.save();
  x.globalCompositeOperation = "soft-light";
  soft(w * 0.022, `rgba(${k.sun},.75)`, 0, 0);
  for (const at of [0.03, 0.17]) {
    x.beginPath();
    const a = w * at - w * 4, g = w * 0.115, s = h * 0.42;
    x.moveTo(a + s, -h * 0.1);
    x.lineTo(a + s + g, -h * 0.1);
    x.lineTo(a + g - s * 0.2, box.floor);
    x.lineTo(a - s * 0.2, box.floor);
    x.fill();
  }
  x.restore();
  // Where the wall meets the table it is a little darker
  const foot = x.createLinearGradient(0, box.floor - tall * 0.2, 0, box.floor);
  foot.addColorStop(0, `rgba(${k.dark},0)`);
  foot.addColorStop(1, `rgba(${k.dark},.5)`);
  x.fillStyle = foot;
  x.fillRect(0, box.floor - tall * 0.2, w, tall * 0.2 + 4);
}

/** Reflections: two tall soft boxes, one overhead, in a warm room. */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const box = (w: number, h: number, at: [number, number, number], power: number, tint = "#fff4e6") => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...at);
    m.lookAt(0, 0.8, 0);
    s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: "#a8957f", side: THREE.BackSide })));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(19, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#cdb9a0" }));
  floor.position.y = -1;
  s.add(floor);
  box(3, 9, [-8, 4, 3.5], 7);
  box(1.4, 8, [7.5, 4, 1], 5);
  box(8, 5, [0, 11, 1], 4);
  box(5, 3, [2, 3, -11], 2);
  box(2.2, 3.2, [6, 1.2, 9], 3.2);
  box(1, 5, [-5, 0.8, 9.5], 3);
  // Dark cards on either side give glass and steel a crisp edge
  box(2, 9, [-6, 3, -4], 0.12, "#5a3a28");
  box(2.4, 9, [8, 3, 5.5], 0.12, "#5a3a28");
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.012);
  pm.dispose();
  disposeTree(s);
  return env;
}

/** A steel pouring jug. Its origin is the tip of the spout, so it tips from there. */
function jug() {
  const pts: [number, number][] = [[0, 0.02], [0.42, 0.02], [0.46, 0], [0.485, 0.03], [0.49, 0.1], [0.47, 0.6], [0.455, 0.9], [0.465, 1.02], [0.485, 1.05], [0.475, 1.062], [0.45, 1.04], [0.435, 0.9], [0.45, 0.6], [0.465, 0.12], [0.4, 0.05], [0, 0.05]];
  // More rows near the lip, so the spout bends smoothly
  const rows: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const parts = Math.abs(pts[i + 1][1] - pts[i][1]) > 0.15 ? 8 : 1;
    for (let k = 0; k < parts; k++) rows.push(new THREE.Vector2(lerp(pts[i][0], pts[i + 1][0], k / parts), lerp(pts[i][1], pts[i + 1][1], k / parts)));
  }
  rows.push(new THREE.Vector2(...pts[pts.length - 1]));
  const g = new THREE.LatheGeometry(rows, 120, -Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = Math.exp(-((a / 0.34) ** 2)) * smoothstep(p.getY(i), 0.62, 1.06);
    if (Math.hypot(p.getX(i), p.getZ(i)) < 0.3) continue;
    p.setX(i, p.getX(i) + k * 0.24);
    p.setY(i, p.getY(i) + k * 0.05);
    p.setZ(i, p.getZ(i) * (1 - k * 0.25));
  }
  g.computeVertexNormals();
  const steel = new THREE.MeshStandardMaterial({ color: "#d8d1c7", metalness: 1, roughness: 0.24, side: THREE.DoubleSide });
  const body = new THREE.Mesh(g, steel);
  const grip = new THREE.CatmullRomCurve3([[-0.45, 0.9], [-0.68, 0.94], [-0.86, 0.82], [-0.86, 0.45], [-0.76, 0.22], [-0.48, 0.2]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(grip, 48, 0.045, 14), steel);
  handle.scale.z = 1.5;
  body.castShadow = handle.castShadow = true;
  const inner = new THREE.Group();
  inner.add(body, handle);
  inner.position.set(-0.72, -1.1, 0);
  const root = new THREE.Group();
  root.add(inner);
  return root;
}

/** Falling wax: it leaves the spout sideways, then thins as it speeds up. */
function stream() {
  const RINGS = 28, SIDES = 14;
  const g = new THREE.CylinderGeometry(1, 1, 1, SIDES, RINGS, true);
  const angles = Array.from({ length: g.attributes.position.count }, (_, i) => [Math.floor(i / (SIDES + 1)) / RINGS, ((i % (SIDES + 1)) / SIDES) * Math.PI * 2]);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: "#f1d9a8", roughness: 0.1, clearcoat: 1, emissive: "#8a5a1c", emissiveIntensity: 0.12 }));
  m.frustumCulled = false;
  /** Heights are measured down from the spout. */
  return Object.assign(m, {
    flow(tail: number, head: number, side: number, t: number) {
      const p = g.attributes.position;
      angles.forEach(([k, a], i) => {
        const y = lerp(tail, head, k);
        const r = 0.052 - 0.022 * Math.min(1, y / 2) + Math.sin(y * 5 - t * 11) * 0.001;
        p.setXYZ(i, side * 0.13 * Math.sqrt(Math.max(0, y)) + Math.sin(a) * r, -y, Math.cos(a) * r);
      });
      p.needsUpdate = true;
    },
  });
}

/** A soft mould with a capsule-shaped well and a pin for the hole. */
function mould(size: number) {
  const block = new THREE.Shape();
  const w = 0.92, h = 1.42, r = 0.26;
  block.moveTo(-w + r, -h).lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r).lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h);
  const silicone = new THREE.MeshPhysicalMaterial({ color: "#e3c9ab", roughness: 0.55, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color("#ffe6d2") });
  const well = outline("capsule");
  well.holes.length = 0;
  const flat = block.clone();
  block.holes.push(new THREE.Path(well.getPoints(40).map((p) => p.multiplyScalar(size * 1.012))));
  const o = { bevelSize: 0.025, bevelThickness: 0.025, bevelOffset: -0.025, bevelSegments: 4, curveSegments: 24 };
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(block, { ...o, depth: 0.31 }), silicone);
  const base = new THREE.Mesh(new THREE.ExtrudeGeometry(flat, { ...o, depth: 0.01 }), silicone);
  wall.position.z = 0.025;
  base.position.z = 0.025;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * size, 0.058 * size, 0.3, 20).rotateX(Math.PI / 2), silicone);
  pin.position.set(0, HOLE.capsule * size, 0.2);
  const g = new THREE.Group();
  g.add(wall, base, pin);
  g.rotation.x = -Math.PI / 2;
  g.traverse((m) => (m.castShadow = m.receiveShadow = true));
  return g;
}

export async function mountMaking(el: HTMLElement, panels: HTMLElement[], start: number): Promise<Making> {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  el.append(renderer.domElement);

  const scene = new THREE.Scene();
  const env = studio(renderer);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.86;

  const key = new THREE.DirectionalLight("#fff5e9", 1.5);
  key.position.set(-3.6, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 10;
  key.shadow.blurSamples = 20;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  const fill = new THREE.DirectionalLight("#ffe9d2", 0.7);
  fill.position.set(6, 3, 6);
  scene.add(key, fill);
  const maps = [radial("64,32,18", 0.95), radial("214,98,20", 0.9), radial("255,176,92", 1)];
  const flat = (map: THREE.Texture, w: number, h: number, y: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.y = y;
    return m;
  };
  const time = { value: 0 };

  /* ---------- The candle, on the left ---------- */
  const left = new THREE.Group();
  const jar = await buildJar();
  const flame = flameMesh(jar.burn, time, 1);
  flame.position.copy(jar.flames[0]);
  const jarFoot = flat(maps[0], 2.9, 2.9, 0.004);
  // Light through amber glass leaves a warm patch
  const patch = flat(maps[1], 3.2, 1.9, 0.006);
  patch.position.set(0.98, 0.006, -0.72);
  patch.rotation.y = 0.68;
  const light = new THREE.PointLight("#ff9a45", 0, 9, 1.8);
  light.position.copy(jar.flames[0]).y += 0.32;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[2], transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  halo.position.copy(jar.flames[0]).y += 0.25;
  halo.scale.setScalar(4);
  halo.renderOrder = 5;
  jar.group.add(flame, light, halo);
  left.add(jar.group, jarFoot, patch);

  /* ---------- The freshener, on the right ---------- */
  const right = new THREE.Group();
  const SIZE = 1.16, FLOOR = 0.075;
  const tray = mould(SIZE);
  tray.rotation.z = -0.16;
  const piece = buildSachet({
    shape: "capsule",
    wax: "#f6eddb",
    flowers: [
      { id: "fern", x: -0.13, y: 0.2, h: 0.86, r: 0.2 },
      { id: "ammi-red", x: 0.2, y: 0.32, h: 0.38, r: -0.2 },
      { id: "lavender", x: 0.25, y: -0.08, h: 0.36, r: 0.3 },
      { id: "strawflower-red", x: 0, y: -0.5, h: 0.78 },
    ],
  }, 1.9);
  piece.root.scale.setScalar(SIZE);
  const soft = piece.wax.material as THREE.MeshPhysicalMaterial;
  // While it is being poured, the wax spreads out from where it lands
  const spread = { value: 0 };
  soft.onBeforeCompile = (s) => {
    s.uniforms.uSpread = spread;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFlat;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlat = position.xy;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFlat;\nuniform float uSpread;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat an = atan(vFlat.y, vFlat.x);\nif (length(vFlat) > uSpread * (1. + .07 * sin(an * 3. + 1.) + .04 * sin(an * 7.))) discard;");
  };
  const firm = new THREE.Color("#f6eddb"), melted = new THREE.Color("#ecd19a");
  const trayFoot = flat(maps[0], 2.9, 3.9, 0.004);
  right.add(tray, trayFoot, piece.root);

  /* ---------- Two jugs ---------- */
  const pours = [
    { side: 1, home: left, tip: new THREE.Vector3(-0.3, 2.72, 0.05), jug: jug(), wax: stream() },
    { side: -1, home: right, tip: new THREE.Vector3(0.18, 1.95, 0.1), jug: jug(), wax: stream() },
  ];
  pours.forEach((p) => {
    if (p.side < 0) p.jug.rotation.y = Math.PI;
    p.wax.position.copy(p.tip);
    p.home.add(p.jug, p.wax);
  });
  scene.add(left, right);
  const grain = await loadImage(plasterUrl);
  const tables = await Promise.all(WALLS.map(async (k, i) => {
    const map = await new THREE.TextureLoader().loadAsync(k.wood);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    map.rotation = k.turn;
    map.repeat.set(5, 5);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, color: k.tone, roughness: 0.5, envMapIntensity: 0.55 }));
    top.position.set(0, -0.002, BACK + 12);
    top.receiveShadow = true;
    [left, right][i].add(top);
    return map;
  }));

  /* ---------- Framing ---------- */
  // Each half has its own camera, straight in front of it, so nothing leans
  const TILT = degToRad(17), TALL = 3.4, WIDE = 2.75, AIM = 1.16;
  const views = [left, right].map((group, i) => {
    const canvas = document.createElement("canvas");
    const wall = new THREE.CanvasTexture(canvas);
    wall.colorSpace = THREE.SRGBColorSpace;
    return { group, panel: panels[i], canvas, wall, camera: new THREE.PerspectiveCamera(17, 1, 0.5, 80), x: 0, y: 0, w: 1, h: 1 };
  });
  let W = 1, H = 1;
  const place = () => {
    W = el.clientWidth || 1;
    H = el.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H);
    const all = el.getBoundingClientRect();
    views.forEach((v, i) => {
      const p = v.panel.getBoundingClientRect(), f = v.panel.querySelector("[data-focus]")!.getBoundingClientRect();
      Object.assign(v, { x: Math.round(p.left - all.left), y: Math.round(p.top - all.top), w: Math.round(p.width), h: Math.round(p.height) });
      const t = Math.tan(degToRad(v.camera.fov / 2)) * 2;
      const dist = Math.max((TALL * v.h) / f.height, (WIDE * v.h) / f.width) / t;
      const fx = f.left - p.left, fy = f.top - p.top;
      v.camera.aspect = v.w / v.h;
      v.camera.setViewOffset(v.w, v.h, v.w / 2 - (fx + f.width / 2), v.h / 2 - (fy + f.height / 2), v.w, v.h);
      v.camera.position.set(0, AIM + Math.sin(TILT) * dist, Math.cos(TILT) * dist);
      v.camera.lookAt(0, AIM, 0);
      v.camera.updateMatrixWorld();
      // The table meets the wall a little behind the objects
      const back = new THREE.Vector3(0, 0, BACK).project(v.camera);
      paint(v.canvas, v.w * ratio, v.h * ratio, WALLS[i], { x: fx * ratio, w: f.width * ratio, floor: ((1 - back.y) / 2) * v.h * ratio, top: Math.max(fy - 12, 14) * ratio }, grain);
      v.wall.dispose();
      v.wall.needsUpdate = true;
    });
    kick();
  };
  const show = () => {
    renderer.setScissorTest(true);
    views.forEach((v) => {
      left.visible = v.group === left;
      right.visible = v.group === right;
      scene.background = v.wall;
      const y = H - v.y - v.h;
      renderer.setViewport(v.x, y, v.w, v.h);
      renderer.setScissor(v.x, y, v.w, v.h);
      renderer.render(scene, v.camera);
    });
    left.visible = right.visible = true;
  };

  /* ---------- Each frame ---------- */
  let want = start, now = start, raf = 0, last = 0, seen = true, rest = 0, frames = 0, slow = 0;
  const bed = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -0.16)), up = new THREE.Quaternion();
  const lying = new THREE.Vector3(Math.sin(0.16) * HOLE.capsule * SIZE, FLOOR, -0.12 - Math.cos(0.16) * HOLE.capsule * SIZE), hung = new THREE.Vector3(0, 2.62, 0.7);
  const swing = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1), turn = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0);

  const draw = (dt: number) => {
    // Jumping to a step should be instant; playing should be smooth
    now = calm || Math.abs(want - now) > 0.06 ? want : damp(now, want, 14, dt);
    const p = now, t = time.value;
    const level = clamp((p - 0.205) / 0.225, 0, 1);

    /* Candle */
    const { glass, wick, wax, label, waxTop, waxBottom } = jar.parts;
    const drop = 1 - ease(p, 0, 0.075);
    jar.group.position.y = drop * 1.2;
    (jarFoot.material as THREE.MeshBasicMaterial).opacity = 0.62 * (1 - drop * 0.8);
    (patch.material as THREE.MeshBasicMaterial).opacity = 0.34 * (1 - drop);
    glass.visible = true;
    wax.visible = level > 0.001;
    wax.scale.y = Math.max(0.012, level);
    (wax.material as THREE.MeshPhysicalMaterial).roughness = lerp(0.07, 0.52, ease(p, 0.46, 0.6));
    (wax.material as THREE.MeshPhysicalMaterial).color.set("#f7e8cd").lerp(melted, 0.5 * (1 - ease(p, 0.46, 0.62)));
    const stick = ease(p, 0.56, 0.68);
    label.visible = stick > 0.01;
    label.position.z = (1 - stick) * 1.1;
    const paper = (label as THREE.Mesh).material as THREE.MeshStandardMaterial;
    if (paper.transparent !== stick < 1) {
      paper.transparent = stick < 1;
      paper.needsUpdate = true;
    }
    paper.opacity = Math.min(1, stick * 2);
    // The wick goes in last
    const thread = ease(p, 0.77, 0.87);
    wick.visible = p > 0.765;
    wick.position.y = (1 - thread) * 1.85;
    jar.burn.value = damp(jar.burn.value, p > 0.9 ? 1 : 0, calm ? 1000 : p > 0.9 ? 2.8 : 8, dt);
    const b = jar.burn.value * (calm ? 1 : 1 + Math.sin(t * 9.1) * 0.035 + Math.sin(t * 23.7) * 0.03 + Math.sin(t * 3.3) * 0.04);
    jar.glow.value = b * 0.5;
    flame.visible = b > 0.02;
    light.intensity = b * 0.8;
    halo.material.opacity = b * 0.07;

    /* Freshener */
    tray.position.y = drop * 1.2;
    // Once it is empty the mould slides back out of the way
    tray.position.z = trayFoot.position.z = -0.12 - 0.7 * ease(p, 0.8, 0.92);
    (trayFoot.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - drop * 0.8);
    piece.root.visible = level > 0.001;
    const deep = Math.max(0.02, clamp(0.16 + level * 0.84, 0, 1) * Math.min(1, level * 12));
    spread.value = ease(level, 0, 0.42) * 1.35 + (level >= 1 ? 1 : 0);
    piece.wax.scale.z = deep;
    piece.wax.position.z = (deep * DEPTH) / 2;
    const setting = ease(p, 0.5, 0.74);
    soft.roughness = lerp(0.06, 0.48, setting);
    soft.color.copy(melted).lerp(firm, setting);
    piece.flowers.position.z = DEPTH / 2;
    piece.flowers.children.forEach((f, i) => {
      const s = ease(p, 0.545 + i * 0.038, 0.61 + i * 0.038);
      f.visible = s > 0.01;
      // A soft landing, then a little press into the wax
      f.position.z = DEPTH / 2 + 0.006 + i * 0.012 + (1 - s) * 1.3;
      f.rotation.x = (1 - s) * 0.7;
      f.rotation.y = (1 - s) * (i % 2 ? -0.5 : 0.5);
    });
    const rise = ease(p, 0.765, 0.88), stand = ease(p, 0.79, 0.89);
    piece.root.position.lerpVectors(lying, hung, rise);
    piece.root.quaternion.slerpQuaternions(bed, up, stand);
    const sway = calm ? 0 : stand * (Math.sin(t * 1.5) * 0.035 + Math.exp(-Math.max(0, p - 0.88) * 40) * Math.sin(t * 5) * 0.05);
    piece.root.quaternion.multiply(swing.setFromAxisAngle(axis, sway)).multiply(turn.setFromAxisAngle(yAxis, stand * (0.2 + (calm ? 0 : Math.sin(t * 0.9) * 0.16))));
    const tie = ease(p, 0.87, 0.94);
    piece.cord.visible = tie > 0.01;
    piece.cord.scale.y = Math.max(0.01, tie);
    piece.cord.position.z = DEPTH / 2;

    /* Jugs */
    pours.forEach(({ side, tip, jug: j, wax: flow }) => {
      const come = ease(p, 0.09, 0.165), go = ease(p, 0.45, 0.53);
      j.visible = come > 0 && go < 1;
      const away = 1 - come + go;
      j.position.set(tip.x - side * away * 1.5, tip.y + away * 2.6, tip.z);
      const tip2 = ease(p, 0.15, 0.2) * (1 - ease(p, 0.425, 0.465));
      // It tips further as it empties
      j.rotation.z = -(tip2 * lerp(0.95, 1.4, level) + 0.05);
      const begin = ease(p, 0.185, 0.21), end = ease(p, 0.425, 0.45);
      flow.visible = begin > 0 && end < 1;
      if (!flow.visible) return;
      const land = tip.y - (side > 0 ? lerp(waxBottom, waxTop, level) : FLOOR + deep * DEPTH * SIZE) + 0.02;
      flow.flow(lerp(0, land, end * end), lerp(0.02, land, begin * begin), side, t);
    });
    show();
  };

  const tick = (ms: number) => {
    raf = 0;
    const gap = ms - last, dt = clamp(gap / 1000, 0, 0.05);
    last = ms;
    if (!calm) time.value += dt;
    draw(calm ? 0.05 : dt);
    // If the device struggles, trade a little sharpness for smooth movement
    if (++frames > 20 && gap < 200) {
      slow = slow * 0.95 + gap * 0.05;
      if (frames > 80 && slow > 26 && ratio > 1) {
        ratio = Math.max(1, ratio * 0.75);
        frames = slow = 0;
        place();
      }
    }
    if (seen && (!calm || --rest > 0)) raf = requestAnimationFrame(tick);
  };
  function kick() {
    rest = 12;
    if (raf || !seen) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  const size = new ResizeObserver(place);
  size.observe(el);
  panels.forEach((p) => size.observe(p));
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) kick();
  });
  io.observe(el);
  place();
  await renderer.compileAsync(scene, views[0].camera).catch(() => {});

  return {
    set(at) {
      want = at;
      kick();
    },
    destroy() {
      seen = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      io.disconnect();
      disposeTree(scene);
      env.dispose();
      [...maps, ...tables].forEach((m) => m.dispose());
      views.forEach((v) => v.wall.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
