import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildSachet, DEPTH, disposeTree, flowerMesh, flowerRatio, flowerTexture, HOLE, pearlMesh, wordMesh } from "./sachet";
import { FLOWERS } from "../flowers";
import { inside, WAXES, type Design, type Piece } from "../design";
import type { ShapeId } from "./sachet";

/* The sachet maker: pick pieces up and put them anywhere on the wax. */

const { lerp, degToRad } = THREE.MathUtils;
const WALL_Z = -0.55;
const Z = 11;

type Hooks = {
  box: HTMLElement;
  onSelect: (id: number | null) => void;
  /** Called once when a drag starts, so the step can be undone. */
  onGrab: () => void;
  onMove: (id: number, x: number, y: number) => void;
};

/** Points around the visible edge of a picture, so petals can be kept on the wax. */
const edges = new Map<string, [number, number][]>();
function edgeOf(id: string) {
  const known = edges.get(id);
  if (known) return known;
  const img = flowerTexture(id).image as HTMLImageElement | undefined;
  if (!img?.width) return Array.from({ length: 16 }, (_, i): [number, number] => [Math.cos(i * 0.3927) * 0.45, Math.sin(i * 0.3927) * 0.45]);
  const n = 64;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data;
  const far: ([number, number] | undefined)[] = [];
  const best = new Array(28).fill(-1);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      if (d[(j * n + i) * 4 + 3] < 90) continue;
      const px = (i + 0.5) / n - 0.5;
      const py = 0.5 - (j + 0.5) / n;
      const k = Math.floor(((Math.atan2(py, px) + Math.PI) / (Math.PI * 2)) * 27.99);
      const r = Math.hypot(px, py);
      if (r > best[k]) [best[k], far[k]] = [r, [px, py]];
    }
  const pts = far.filter((p): p is [number, number] => !!p);
  edges.set(id, pts);
  return pts;
}

const extent = (p: Piece): [number, number] => (p.kind === "word" ? [p.s * p.ref.length, p.s] : p.kind === "flower" ? [p.s * flowerRatio(p.ref), p.s] : [p.s, p.s]);

function fits(shape: ShapeId, p: Piece, x = p.x, y = p.y) {
  if (!inside(shape, x, y)) return false;
  const [w, h] = extent(p);
  const c = Math.cos(p.r);
  const s = Math.sin(p.r);
  const pts: [number, number][] = p.kind === "flower" ? edgeOf(p.ref) : [[-0.46, -0.4], [0.46, -0.4], [0.46, 0.4], [-0.46, 0.4], [0, 0.45], [0, -0.45]];
  return pts.every(([a, b]) => inside(shape, x + a * w * c - b * h * s, y + a * w * s + b * h * c));
}

/** Moves a piece the shortest way back onto the wax, shrinking it only if it cannot fit at all. */
export function settle(shape: ShapeId, piece: Piece): Piece {
  const p = { ...piece };
  for (let tries = 0; tries < 40; tries++) {
    if (fits(shape, p)) return p;
    for (let r = 0.02; r < 1.9; r += r < 0.3 ? 0.02 : 0.05)
      for (let i = 0; i < 24; i++) {
        const x = p.x + Math.cos(i * 0.2618) * r;
        const y = p.y + Math.sin(i * 0.2618) * r;
        if (fits(shape, p, x, y)) return { ...p, x, y };
      }
    p.s *= 0.92;
  }
  return p;
}

export function mountMaker(el: HTMLElement, hooks: Hooks) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const c = renderer.domElement;
  el.append(c);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight();
  sun.position.set(-4, 4.6, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 11;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 0.5, far: 20 });
  // The wall itself is the page's background; this only catches the shadow.
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial());
  shade.position.z = WALL_Z;
  shade.receiveShadow = true;
  scene.add(sun, shade);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  camera.position.z = Z;

  const rig = new THREE.Group();
  scene.add(rig);
  const nodes = new Map<number, THREE.Object3D>();
  let base: ReturnType<typeof buildSachet> | null = null;
  let baseKey = "";
  let design: Design | null = null;
  let selected: number | null = null;
  let k = 1;
  let yaw = 0;
  let turning = false;
  let viewH = 1;
  const topZ = DEPTH / 2;

  /* Draws only when something changed, so the page stays smooth. */
  let raf = 0;
  /* Movement: new pieces drop in and settle, the freshener swings on its cord, wax changes colour smoothly. */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = 0;
  let speed = 0;
  let last = 0;
  let posed = false;
  const tint = new THREE.Color();
  const born = new Map<number, number>();
  const swing = (push: number) => {
    if (calm) return;
    speed += push;
    wake();
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };
  function draw() {
    raf = 0;
    if (!turning && Math.abs(yaw) > 0.001) {
      yaw = lerp(yaw, 0, 0.1);
      if (Math.abs(yaw) <= 0.001) yaw = 0;
      wake();
    }
    rig.rotation.y = yaw;
    const t = performance.now();
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    if (posed || (Math.abs(angle) < 0.0004 && Math.abs(speed) < 0.002)) angle = speed = 0;
    else {
      speed += (-34 * angle - 2.6 * speed) * dt;
      angle += speed * dt;
      wake();
    }
    // It hangs from a point above the picture, so a swing moves it sideways too.
    rig.rotation.z = angle;
    rig.position.set(Math.sin(angle) * 2.6 * k, -0.03 * k + (1 - Math.cos(angle)) * 2.6 * k, 0);
    if (base && !base.wax.material.map && !base.wax.material.color.equals(tint)) {
      const m = base.wax.material;
      if (posed || calm || Math.abs(m.color.r - tint.r) + Math.abs(m.color.g - tint.g) + Math.abs(m.color.b - tint.b) < 0.006) m.color.copy(tint);
      else {
        m.color.lerp(tint, 1 - Math.exp(-dt * 9));
        wake();
      }
      m.emissive.copy(m.color).multiplyScalar(0.9);
    }
    place(t);
    rig.updateMatrixWorld();
    frame();
    renderer.render(scene, camera);
  }

  const place = (t: number) => {
    design?.pieces.forEach((p, i) => {
      const o = nodes.get(p.id);
      if (!o) return;
      const [w, h] = extent(p);
      o.position.set(p.x, p.y, p.kind === "flower" ? topZ + 0.006 + i * 0.008 : topZ + p.s * 0.16 + i * 0.004);
      o.rotation.z = p.r;
      // 0 is still in the air, 1 has landed. It lands a touch large, then settles.
      const u = posed || calm ? 1 : Math.min(1, Math.max(0, (t - (born.get(p.id) ?? 0)) / 520));
      const grow = 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
      if (u < 1) {
        o.position.z += (1 - u) ** 2 * 1.1;
        o.rotation.z += (1 - u) ** 2 * 0.7;
        wake();
      }
      o.visible = u > 0;
      if (p.kind === "flower") o.scale.set(w * grow, h * grow, 1);
      else o.scale.setScalar(p.s * grow);
      o.traverse((n) => (n.renderOrder = i + 1));
    });
  };

  const v = new THREE.Vector3();
  const frame = () => {
    const p = design?.pieces.find((q) => q.id === selected);
    const show = !!p && Math.abs(yaw) < 0.08;
    hooks.box.hidden = !show;
    if (!p || !show) return;
    v.set(p.x, p.y, topZ).applyMatrix4(rig.matrixWorld).project(camera);
    const px = (el.clientHeight / viewH) * k * (Z / (Z - topZ * k));
    const [w, h] = extent(p);
    const b = hooks.box.style;
    b.width = `${Math.max(34, w * px + 10)}px`;
    b.height = `${Math.max(34, h * px + 10)}px`;
    b.transform = `translate(${((v.x + 1) / 2) * el.clientWidth}px, ${((1 - v.y) / 2) * el.clientHeight}px) translate(-50%, -50%) rotate(${-p.r}rad)`;
  };

  const dress = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    sun.color.set(dark ? "#ffd2a6" : "#fff3e4");
    sun.intensity = dark ? 1.9 : 2.5;
    scene.environmentIntensity = dark ? 0.24 : 0.46;
    // The wall behind is always a deep colour, so the shadow is too.
    shade.material.color.set("#160407");
    shade.material.opacity = 0.44;
    wake();
  };
  const ro = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    viewH = 2 * Math.tan(degToRad(camera.fov / 2)) * Z;
    k = Math.min(viewH / 2.84, (viewH * camera.aspect) / 1.95);
    rig.scale.setScalar(k);
    draw();
  });
  ro.observe(el);
  const mo = new MutationObserver(dress);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  THREE.DefaultLoadingManager.onLoad = wake;
  dress();
  FLOWERS.forEach((f) => flowerTexture(f.id));

  const ray = new THREE.Raycaster();
  const inv = new THREE.Matrix4();
  /** Turns a screen point into a point on the face of the sachet. */
  const toFace = (cx: number, cy: number) => {
    const r = c.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera);
    const local = ray.ray.applyMatrix4(inv.copy(rig.matrixWorld).invert());
    const t = (topZ - local.origin.z) / local.direction.z;
    return { x: local.origin.x + local.direction.x * t, y: local.origin.y + local.direction.y * t };
  };
  const hit = (x: number, y: number) => {
    const list = design?.pieces ?? [];
    // The selected piece wins, so it can be dragged out from under others.
    const order = [...list.filter((p) => p.id === selected), ...[...list].reverse()];
    return order.find((p) => {
      const co = Math.cos(-p.r);
      const si = Math.sin(-p.r);
      const [w, h] = extent(p);
      return Math.abs((x - p.x) * co - (y - p.y) * si) < Math.max(0.1, w * 0.46) && Math.abs((x - p.x) * si + (y - p.y) * co) < Math.max(0.1, h * 0.46);
    });
  };

  let drag: { id: number; dx: number; dy: number; moved: boolean } | null = null;
  let start = { x: 0, y: 0 };
  let lastX = 0;
  const moveTo = (id: number, x: number, y: number) => {
    const p = design!.pieces.find((q) => q.id === id);
    if (!p) return;
    const s = settle(design!.shape, { ...p, x, y });
    hooks.onMove(id, s.x, s.y);
  };
  const down = (e: PointerEvent) => {
    if (!design || !e.isPrimary) return;
    const f = toFace(e.clientX, e.clientY);
    const p = Math.abs(yaw) < 0.2 ? hit(f.x, f.y) : undefined;
    start = { x: e.clientX, y: e.clientY };
    lastX = e.clientX;
    c.setPointerCapture(e.pointerId);
    if (p) {
      drag = { id: p.id, dx: p.x - f.x, dy: p.y - f.y, moved: false };
      hooks.onSelect(p.id);
    } else turning = true;
  };
  const move = (e: PointerEvent) => {
    if (!design) return;
    const far = Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4;
    if (drag) {
      if (!drag.moved && !far) return;
      if (!drag.moved) hooks.onGrab();
      drag.moved = true;
      const f = toFace(e.clientX, e.clientY);
      moveTo(drag.id, f.x + drag.dx, f.y + drag.dy);
    } else if (turning) {
      if (far) yaw += (e.clientX - lastX) * 0.011;
      lastX = e.clientX;
      wake();
    } else {
      const f = toFace(e.clientX, e.clientY);
      c.style.cursor = hit(f.x, f.y) ? "move" : "grab";
    }
  };
  const up = (e: PointerEvent) => {
    const tap = Math.hypot(e.clientX - start.x, e.clientY - start.y) <= 4;
    if (turning && tap && design && e.type === "pointerup") {
      // Tap the wax to send the selected piece there; tap the wall to let go.
      const f = toFace(e.clientX, e.clientY);
      if (selected !== null && inside(design.shape, f.x, f.y)) {
        hooks.onGrab();
        moveTo(selected, f.x, f.y);
      } else hooks.onSelect(null);
    }
    yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    drag = null;
    turning = false;
    wake();
  };
  // The page scrolls normally unless a finger lands on a piece.
  const touch = (e: TouchEvent) => {
    const f = toFace(e.touches[0].clientX, e.touches[0].clientY);
    if (hit(f.x, f.y)) e.preventDefault();
  };
  c.style.touchAction = "pan-y";
  c.addEventListener("pointerdown", down);
  c.addEventListener("pointermove", move);
  c.addEventListener("pointerup", up);
  c.addEventListener("pointercancel", up);
  c.addEventListener("touchstart", touch, { passive: false });

  return {
    set(next: Design, sel: number | null) {
      design = next;
      selected = sel;
      const swirl = WAXES.find((w) => w.hex === next.wax)?.swirl;
      const key = next.shape + (swirl ?? "");
      tint.set(next.wax);
      if (key !== baseKey) {
        if (base) {
          rig.remove(base.root);
          disposeTree(base.root);
        }
        const was = base && !base.wax.material.map ? `#${base.wax.material.color.getHexString()}` : next.wax;
        base = buildSachet({ shape: next.shape, wax: swirl ? next.wax : was, swirl, flowers: [] }, 5);
        base.root.position.y = HOLE[next.shape];
        rig.add(base.root);
        if (baseKey) swing(0.55);
        baseKey = key;
      }
      const live = new Set(next.pieces.map((p) => p.id));
      for (const [id, o] of nodes)
        if (!live.has(id)) {
          rig.remove(o);
          disposeTree(o);
          nodes.delete(id);
          born.delete(id);
        }
      let fresh = 0;
      for (const p of next.pieces) {
        if (nodes.has(p.id)) continue;
        const node = p.kind === "flower" ? flowerMesh(p.ref) : p.kind === "pearl" ? pearlMesh() : wordMesh(p.ref);
        rig.add(node);
        nodes.set(p.id, node);
        // Several at once land one after the other
        born.set(p.id, performance.now() + fresh++ * 110);
      }
      if (fresh === 1) swing(0.22);
      wake();
    },
    swing,
    /** Where a point on the wax is on the screen. */
    at(x: number, y: number) {
      const p = new THREE.Vector3(x, y, topZ).applyMatrix4(rig.matrixWorld).project(camera);
      const r = c.getBoundingClientRect();
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
    },
    /** Where a dragged piece lands, or null when it is dropped off the wax. */
    drop(cx: number, cy: number) {
      const f = toFace(cx, cy);
      return design && Math.abs(f.x) < 1.1 && Math.abs(f.y) < 1.2 ? f : null;
    },
    settle,
    /** Picture of the design for the bag, or for saving. */
    picture(width: number, quality: number, wall: [string, string]) {
      yaw = 0;
      posed = true;
      draw();
      posed = false;
      const cut = Math.min(c.width, c.height * 0.8);
      const o = document.createElement("canvas");
      o.width = width;
      o.height = Math.round(width * 1.25);
      const x = o.getContext("2d")!;
      const g = x.createRadialGradient(o.width * 0.38, o.height * 0.3, 0, o.width * 0.5, o.height * 0.5, o.height * 0.8);
      g.addColorStop(0, wall[0]);
      g.addColorStop(1, wall[1]);
      x.fillStyle = g;
      x.fillRect(0, 0, o.width, o.height);
      x.drawImage(c, (c.width - cut) / 2, (c.height - cut * 1.25) / 2, cut, cut * 1.25, 0, 0, o.width, o.height);
      return o.toDataURL("image/jpeg", quality);
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      disposeTree(scene);
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      c.remove();
    },
  };
}
export type MakerScene = ReturnType<typeof mountMaker>;
