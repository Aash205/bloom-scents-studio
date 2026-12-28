import { useEffect, useRef, type CSSProperties } from "react";
import { still, useLook } from "./look";

const files = import.meta.glob("./hero/*.webp", { eager: true, import: "default" }) as Record<string, string>;
export const heroPic = (n: string) => files[`./hero/${n}.webp`];

/** Our own fresheners. `hx` is where the hole sits across the wax, `x` the place on the rod, `rope` how far down it hangs. */
const HANGING = [
  { id: "blush", alt: "Tablet freshener with pink baby's breath, lavender and a pink strawflower", ratio: 492 / 1044, hx: 0.492, x: 0.17, rope: 0.12 },
  { id: "strawflower", alt: "Capsule freshener with a deep red strawflower, green sprigs and lavender", ratio: 488 / 1044, hx: 0.493, x: 0.5, rope: 0.27 },
  { id: "spice", alt: "Tablet freshener with star anise and cardamom", ratio: 542 / 1044, hx: 0.521, x: 0.83, rope: 0.08 },
];

/** Three fresheners swinging on their cords. Push or drag them. They get a fresh push each time `on` turns true. */
export default function Hanging({ on }: { on: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const push = useRef<() => void>(() => {});
  const from = useLook("hang");

  useEffect(() => {
    if (still()) return;
    const el = stage.current!;
    const s = [...el.querySelectorAll<HTMLElement>(".hang")].map((node, i) => ({ node, i, a: [1.6, -2, 1.8][i], v: 0 }));
    let raf = 0, last = 0, px = 0;
    let held: (typeof s)[number] | null = null;
    push.current = () => s.forEach((o) => (o.v += [16, -13, 18][o.i]));
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      for (const o of s) {
        const breeze = Math.sin(now / 1900 + o.i * 2.1) * 1.5 + Math.sin(now / 3100 + o.i) * 0.9;
        o.v = (o.v + (-5.5 * o.a + breeze) * dt) * Math.exp(-0.55 * dt);
        o.a = Math.max(-13, Math.min(13, o.a + o.v * dt));
        o.node.style.transform = `rotate(${o.a.toFixed(3)}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (e.isIntersecting) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    const find = (t: EventTarget | null) => s.find((o) => o.node.contains(t as Node)) ?? null;
    const move = (e: PointerEvent) => {
      const d = Math.max(-24, Math.min(24, e.clientX - px));
      px = e.clientX;
      const o = held ?? find(e.target);
      // The hinge is above, so pushing right turns the freshener anticlockwise.
      if (o) o.v -= d * (held ? 0.55 : 0.2);
    };
    const down = (e: PointerEvent) => {
      px = e.clientX;
      held = find(e.target);
    };
    const up = () => (held = null);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", down);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, []);
  useEffect(() => {
    if (on) push.current();
  }, [on]);

  return (
    <div className={`hang-stage from-${from}${on ? "" : " away"}`} ref={stage} aria-hidden={!on}>
      {from === "rod" && <i className="rail" style={{ backgroundImage: `url(${heroPic("rail")})` }} />}
      {HANGING.map((h) => (
        <div key={h.id} className="drop">
          <div className="hang" style={{ "--ratio": h.ratio, "--hx": h.hx, "--x": h.x, "--rope": h.rope } as CSSProperties}>
            <i className="twine" style={{ backgroundImage: `url(${heroPic("twine")})` }} />
            <div>
              <img className="cast" src={heroPic(`${h.id}-shadow`)} alt="" draggable={false} />
              <img src={heroPic(h.id)} alt={h.alt} draggable={false} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
