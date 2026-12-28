import * as THREE from "three";
import { homeUrl } from "../homePhotos";

export type Candle = {
  group: THREE.Group;
  /** Where each flame sits, at the tip of its wick. */
  flames: THREE.Vector3[];
  height: number;
  radius: number;
  /** 0 is out, 1 is burning. */
  burn: { value: number };
  /** How strongly the wax shines from inside. */
  glow: { value: number };
  /** Moved one by one while the jar is being made. */
  parts: { glass: THREE.Object3D; wick: THREE.Object3D; wax: THREE.Mesh; label: THREE.Object3D; waxTop: number; waxBottom: number };
};

/* ---------- Materials ---------- */

/** Wax that lights up from inside around the flame, as real wax does. */
function waxMaterial(color: string, flames: THREE.Vector3[], glow: { value: number }, o: { reach?: number; strength?: number; rough?: number } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.52, clearcoat: 0.18, clearcoatRoughness: 0.45, sheen: 0.25, sheenColor: new THREE.Color("#ffe9cf"), sheenRoughness: 0.6 });
  const spots = [0, 1, 2].map((i) => flames[i] ?? flames[0]);
  m.onBeforeCompile = (s) => {
    s.uniforms.uBurn = glow;
    s.uniforms.uSpots = { value: spots };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 lp = vec4(position, 1.);\n#ifdef USE_INSTANCING\nlp = instanceMatrix * lp;\n#endif\nvLocal = lp.xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nuniform float uBurn;\nuniform vec3 uSpots[3];")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float d = min(distance(vLocal, uSpots[0]), min(distance(vLocal, uSpots[1]), distance(vLocal, uSpots[2])));
        float g = exp(-d * ${(o.reach ?? 1.7).toFixed(2)});
        totalEmissiveRadiance += mix(vec3(1., .3, .06), vec3(1., .66, .3), g) * g * uBurn * ${(o.strength ?? 1.5).toFixed(2)};`);
  };
  return m;
}

const tile = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, colour = false) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/** Coloured glass: every wall it is seen through tints what is behind it, more so at a glancing angle. */
function glassTint(tint: [number, number, number], side: THREE.Side) {
  return new THREE.ShaderMaterial({
    side,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.SrcColorFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    uniforms: { uTint: { value: new THREE.Vector3(...tint) } },
    vertexShader: "varying vec3 vN, vV; varying float vY; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; vY = position.y; gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN, vV; varying float vY; uniform vec3 uTint; void main() { float c = abs(dot(normalize(vN), normalize(vV))); float thick = .72 + .3 / max(c, .22) + .9 * (1. - smoothstep(.02, .2, vY)); gl_FragColor = vec4(pow(uTint, vec3(thick)), 1.); }",
  });
}

/* ---------- Shapes ---------- */

const lathe = (pts: [number, number][], seg = 128) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

function wick(at: THREE.Vector3, len: number, burn: { value: number }, lean = 0.02) {
  const base = at.clone().add(new THREE.Vector3(0, -len, 0));
  const curve = new THREE.CatmullRomCurve3([base, base.clone().add(new THREE.Vector3(lean * 0.4, len * 0.5, 0)), at.clone().add(new THREE.Vector3(0, 0, 0))]);
  const weave = tile(16, 32, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 16, 32);
    c.strokeStyle = "#777";
    c.lineWidth = 3;
    for (let i = -16; i < 48; i += 8) {
      c.beginPath();
      c.moveTo(0, i);
      c.lineTo(16, i + 12);
      c.stroke();
    }
  });
  weave.repeat.set(26, 2);
  const m = new THREE.MeshStandardMaterial({ color: "#e9dcc3", roughness: 0.95, bumpMap: weave, bumpScale: 1.5 });
  // The tip chars once it has been lit
  m.onBeforeCompile = (s) => {
    s.uniforms.uBurn = burn;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vUp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvUp = uv.x;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vUp;\nuniform float uBurn;").replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= mix(1., .06, smoothstep(${(1 - 0.21 / len).toFixed(3)}, ${(1 - 0.065 / len).toFixed(3)}, vUp) * min(uBurn * 2., 1.));`);
  };
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.027, 10), m);
  mesh.castShadow = true;
  return mesh;
}

/** The paper label from the real jars. */
async function labelTexture() {
  const t = await new THREE.TextureLoader().loadAsync(homeUrl("label"));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Our amber jar, modelled on the product photo. */
export async function buildJar(): Promise<Candle> {
  const group = new THREE.Group();
  const burn = { value: 0 }, glow = { value: 0 };
  const flames = [new THREE.Vector3(0, 1.93, 0)];
  const R = 0.92, H = 2.26, WAX = 1.66, BOTTOM = 0.16;

  const outer: [number, number][] = [[0, 0.03], [0.72, 0.03], [0.76, 0], [0.82, 0.004], [0.875, 0.035], [0.9, 0.09], [R, H - 0.03], [0.912, H - 0.008], [0.9, H]];
  const amber: [number, number, number] = [0.87, 0.5, 0.19];
  const far = new THREE.Mesh(lathe(outer), glassTint(amber, THREE.BackSide));
  const front = new THREE.Mesh(far.geometry, glassTint(amber, THREE.FrontSide));
  const shine = new THREE.Mesh(
    lathe([...outer, [0.887, H - 0.008], [0.878, H - 0.03], [0.862, 0.2], [0.82, 0.145], [0.74, 0.13], [0, 0.13]]),
    new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.04, ior: 1.95, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  // Keep the soft boxes, drop the grey film a dark surface would pick up from the room
  shine.material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = max(outgoingLight - .075, 0.) * 1.5;\n#include <opaque_fragment>");
  };
  // Back wall, then the flame, then the front wall, then reflections on top
  far.renderOrder = 1;
  front.renderOrder = 3;
  shine.renderOrder = 4;
  shine.castShadow = true;
  const glass = new THREE.Group();
  glass.add(far, front, shine);

  // Wax climbs a little where it touches the glass
  const wax = new THREE.Mesh(lathe([[0, 0], [0.845, 0], [0.855, 0.05], [0.861, WAX - BOTTOM + 0.028], [0.845, WAX - BOTTOM + 0.012], [0.79, WAX - BOTTOM], [0.3, WAX - BOTTOM - 0.006], [0, WAX - BOTTOM - 0.016]]), waxMaterial("#f7e8cd", [new THREE.Vector3(0, WAX - BOTTOM + 0.12, 0)], glow, { reach: 1.75, strength: 1.35 }));
  wax.position.y = BOTTOM;

  const thread = wick(flames[0], 1.35, burn);

  const paper = await labelTexture();
  const span = 1.76;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.9225, 0.9115, 1.4, 96, 1, true, -span / 2, span), new THREE.MeshStandardMaterial({ map: paper, color: "#fff6e8", roughness: 0.82, emissive: "#d9742a", emissiveMap: paper, emissiveIntensity: 0 }));
  label.position.y = 0.9;
  group.add(glass, wax, thread, label);
  return { group, flames, height: H, radius: R, burn, glow, parts: { glass, wick: thread, wax, label, waxTop: WAX, waxBottom: BOTTOM } };
}

/* ---------- Flame ---------- */

const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);

/** One flame that always faces the camera. `burn` grows it from nothing. */
export function flameMesh(burn: { value: number }, time: { value: number }, seed: number) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uBurn: burn, uTime: time, uSeed: { value: seed }, uWind: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uBurn;
      void main() {
        vUv = uv;
        vec3 at = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
        vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
        vec2 s = vec2(.3, .66) * (.35 + .65 * uBurn);
        gl_Position = projectionMatrix * viewMatrix * vec4(at + side * position.x * s.x + vec3(0., position.y * s.y - .06, 0.), 1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uBurn, uTime, uSeed, uWind;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f) - .5; }
      void main() {
        float y = vUv.y, t = uTime + uSeed * 17.;
        float tall = .84 + n1(t * 1.7) * .16;
        float v = y / tall;
        float x = (vUv.x - .5) * 2.;
        x += (n1(t * 1.3) * .5 + n1(t * 3.1 - y * 2.4) * .3 + uWind) * v * v;
        float w = .56 * pow(clamp(v, 0., 1.), .5) * pow(clamp(1. - v, 0., 1.), .78) * 1.5;
        float d = abs(x) / max(w, .001);
        float a = (1. - smoothstep(.55, 1., d)) * step(v, 1.) * smoothstep(0., .1, v);
        float hot = (1. - smoothstep(0., .95, d)) * smoothstep(.05, .3, v) * (1. - smoothstep(.55, 1.05, v));
        vec3 c = mix(vec3(.98, .47, .07), vec3(1., .74, .26), smoothstep(0., .5, hot));
        c = mix(c, vec3(1., .96, .8), smoothstep(.35, .9, hot));
        // Blue foot, and the dark patch round the wick
        c = mix(vec3(.36, .42, .8), c, smoothstep(.04, .22, v));
        a *= mix(.45, 1., smoothstep(.06, .3, v)) * mix(1., .75, smoothstep(.8, 1., v));
        gl_FragColor = vec4(c, a * smoothstep(0., .25, uBurn));
      }`,
  });
  const mesh = new THREE.Mesh(flameGeo, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}

