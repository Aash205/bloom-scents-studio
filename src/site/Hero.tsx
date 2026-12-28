import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import Hanging, { heroPic } from "./Hanging";
import { still } from "./look";

const slides = import.meta.glob("./slides/*.webp", { eager: true, import: "default" }) as Record<string, string>;
const slide = (n: string) => slides[`./slides/${n}.webp`];

/** The three things we make. Jar and moulded photos have a dark and a light version, to suit the theme. */
const KINDS = [
  { id: "sachets", name: "Wax fresheners", text: "Real dried flowers set in scented wax. Hang one in your wardrobe.", to: "/sachets", cta: "Shop wax fresheners", seconds: 8 },
  { id: "jar", name: "Jar candles", alt: "SparkUpp candle in an amber glass jar, on a woven mat with cinnamon sticks", text: "Scented wax poured into glass and stone. Light one when you get home.", to: "/candles?type=jars", cta: "Shop jar candles", seconds: 6 },
  { id: "mould", name: "Moulded candles", alt: "Hand-moulded wax candles", text: "Botanicals, pillars and flowers, moulded in wax and finished by hand.", to: "/candles?type=shaped", cta: "Shop moulded candles", seconds: 6 },
];

/** Fresheners on their cords, then a jar, then moulded candles. Changes by itself, with a pause button. */
export default function Hero() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(() => !still());
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setI((i + 1) % KINDS.length), KINDS[i].seconds * 1000);
    return () => clearTimeout(t);
  }, [i, playing]);

  const light = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    box.current!.style.setProperty("--mx", `${e.clientX - r.left}px`);
    box.current!.style.setProperty("--my", `${e.clientY - r.top}px`);
    box.current!.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    box.current!.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  const kind = KINDS[i];
  return (
    <section className="hero" ref={box} onPointerMove={light}>
      <img className="wall wall-light" src={heroPic("wall-light")} alt="" />
      <img className="wall wall-dark" src={heroPic("wall-dark")} alt="" />
      <i className="hero-light" />
      <div className="wrap hero-in">
        <div className="hero-text">
          <h1>Fragrance that hangs around</h1>
          <div className="swap" key={kind.id}><p>{kind.text}</p><Link className="btn" to={kind.to}>{kind.cta}</Link></div>
          <div className="steps">
            {KINDS.map((k, n) => <button key={k.id} aria-pressed={n === i} className={playing ? "run" : ""} style={{ animationDuration: `${k.seconds}s` }} onClick={() => setI(n)}>{k.name}</button>)}
            <button className="icon play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause the moving pictures" : "Play the moving pictures"}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M9 6v12M15 6v12" : "M8 5.500l10 6.500-10 6.500z"} /></svg>
            </button>
          </div>
        </div>
        <div className={`hero-show${i ? "" : " photos-off"}`}>
          <Hanging on={i === 0} />
          {KINDS.slice(1).map((k, n) => (
            <div key={k.id} className={`hero-photo ${k.id}${n + 1 === i ? " now" : ""}`} aria-hidden={n + 1 !== i}>
              <img className="on-dark" src={slide(`${k.id}-dark`)} alt={k.alt} />
              <img className="on-light" src={slide(`${k.id}-light`)} alt={k.alt} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
