import { useEffect, useRef, useState } from "react";
import { Scene } from "./parts";
import { flowerUrl } from "./flowers";
import { homePhoto } from "./homePhotos";
import { still } from "./look";
import type { Making as Stage } from "./three/making";

const STEPS = [
  { from: 0, name: "Set out", candle: "An amber glass jar, clean and dry.", freshener: "A soft mould, with a pin to leave a hole." },
  { from: 0.09, name: "Pour", candle: "Warm scented wax goes in slowly, by hand.", freshener: "Warm scented wax fills the mould." },
  { from: 0.54, name: "Decorate", candle: "Once the wax is firm, the label goes on.", freshener: "Dried flowers are pressed in while the wax is soft." },
  { from: 0.755, name: "Finish", candle: "The wick goes in last. Then it’s ready to light.", freshener: "Out of the mould, with twine to hang it." },
];
/** Real pieces from the workshop, laid around the edges of each panel. */
const BITS = {
  candle: ["orange-half", "star-anise", "cinnamon", "clove", "orange-wedge"],
  freshener: ["fern", "strawflower-red", "ammi-red", "pressed-rose"],
};
const ends = (i: number) => STEPS[i + 1]?.from ?? 1;
const SECONDS = 16;

/** A candle and a wax freshener made side by side. Plays by itself once it is on screen. */
export default function Making() {
  const box = useRef<HTMLElement>(null);
  const panels = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [at, setAt] = useState(() => (still() ? 1 : 0));
  const live = useRef(at);
  const [run, setRun] = useState(false);
  const step = STEPS.findIndex((_, i) => at < ends(i) || i === 3);

  useEffect(() => {
    live.current = at;
    stage.current?.set(at);
  }, [at]);
  useEffect(() => {
    if (still()) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      setRun(true);
    }, { threshold: 0.5 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!run) return;
    let raf = 0, last = performance.now();
    const go = (t: number) => {
      const dt = Math.max(0, Math.min((t - last) / 1000, 0.1));
      last = t;
      // Wait for the 3D to arrive, so nobody misses the start
      if (stage.current) setAt((v) => Math.min(1, v + dt / SECONDS));
      raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  if (run && at >= 1) setRun(false);

  const jump = (i: number) => {
    setAt(still() ? ends(i) - 0.005 : STEPS[i].from);
    setRun(!still());
  };
  return (
    <section className="making" ref={box} aria-labelledby="making-h">
      <div className="wrap">
        <div className="making-top">
          <h2 id="making-h">Made by hand, side by side</h2>
          <button className="btn btn-line" onClick={() => jump(0)}>Play again</button>
        </div>
        <div className="making-box">
          <Scene
            className="making-stage"
            label="A candle and a wax freshener being made next to each other"
            mount={async (el) => {
              const { mountMaking } = await import("./three/making");
              const s = await mountMaking(el, [...panels.current!.children] as HTMLElement[], live.current);
              s.set(live.current);
              stage.current = s;
              return () => {
                stage.current = null;
                s.destroy();
              };
            }}
          >
            <span className="making-still">{["t-jar", "t-freshener"].map((n) => <img key={n} {...homePhoto(n)} sizes="40vw" alt="" loading="lazy" />)}</span>
          </Scene>
          <div className="making-two" ref={panels}>
            {(["candle", "freshener"] as const).map((k) => (
              <div key={k} className={`making-${k}`}>
                <div data-focus="" />
                <div className="making-say"><h3>{k === "candle" ? "Candle" : "Wax freshener"}</h3><p key={step}>{STEPS[step][k]}</p></div>
                {BITS[k].map((b, i) => <img key={b} className={`bit b${i}`} src={flowerUrl(b)} alt="" loading="lazy" />)}
              </div>
            ))}
          </div>
        </div>
        <ol className="making-steps">
          {STEPS.map((s, i) => (
            <li key={s.name}>
              <button aria-current={i === step ? "step" : undefined} onClick={() => jump(i)}>
                <i><b style={{ transform: `scaleX(${Math.max(0, Math.min(1, (at - s.from) / (ends(i) - s.from)))})` }} /></i>
                <span>{i + 1}. </span>{s.name}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
