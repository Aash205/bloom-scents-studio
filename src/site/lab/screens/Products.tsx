import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CANDLES, SACHETS, type Product } from "../../catalogue";
import { heroPic } from "../../Hanging";
import { still } from "../../look";
import { Photo, priceOf, Quick } from "../../parts";
import { rupees } from "../../bag";
import { Row } from "../Cards";
import { byImg, costOf, imgs } from "../data";

/* PREVIEW ONLY. Five ways to show products on the home page. */

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const LIST = imgs("sachets-floralred", "jar-mason_jar", "mould-rose", "diwali-flower_urli1", "sachets-yellow_floral", "mould-pastel_pillar", "jar-pinkfloral", "diwali-ladoo_candles");

/** 1. Photos on a clothes rail. Drag or scroll it and they swing. */
export function Rail() {
  const box = useRef<HTMLUListElement>(null);
  const [pick, setPick] = useState<Product | null>(null);
  useEffect(() => {
    const el = box.current!;
    if (still()) return;
    let last = el.scrollLeft, a = 0, v = 0, raf = 0;
    const tick = () => {
      const now = el.scrollLeft;
      v += (now - last) * 0.05 - a * 0.05;
      last = now;
      v *= 0.93;
      a = Math.max(-11, Math.min(11, a + v * 0.35));
      el.style.setProperty("--swing", `${a.toFixed(2)}deg`);
      raf = Math.abs(a) + Math.abs(v) > 0.02 ? requestAnimationFrame(tick) : 0;
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    el.addEventListener("scroll", go, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", go);
    };
  }, []);
  const move = (n: number) => box.current!.scrollBy({ left: n * box.current!.clientWidth * 0.6, behavior: still() ? "auto" : "smooth" });
  return (
    <section className="sc sc-rail">
      <div className="wrap sec-head"><h2>Have a look through the rail</h2><div className="rail-move"><button className="btn btn-line" onClick={() => move(-1)}>Back</button><button className="btn btn-line" onClick={() => move(1)}>Next</button></div></div>
      <div className="rail-box"><i className="rail-bar" style={{ backgroundImage: `url(${heroPic("rail")})` }} />
        <ul ref={box}>{LIST.map((p) => <li key={p.key}><i style={{ backgroundImage: `url(${heroPic("twine")})` }} /><button onClick={() => setPick(p)} aria-haspopup="dialog"><Photo name={p.img} alt="" sizes="20rem" /><span><b>{p.name}</b>{priceOf(p)}</span></button></li>)}</ul>
      </div>
      {pick && <Quick p={pick} close={() => setPick(null)} />}
    </section>
  );
}

const BOXES = ["#7a2430", "#2b3f73", "#b9582a", "#4d6340", "#a34d63", "#5b4478"];
/** 2. Matchboxes. They slide open. */
export function Matchbox() {
  const [open, setOpen] = useState(1);
  const [pick, setPick] = useState<Product | null>(null);
  return (
    <section className="sc wrap">
      <h2>Slide one open</h2>
      <ul className="boxes">{LIST.slice(0, 6).map((p, n) => (
        <li key={p.key} className={open === n ? "open" : ""} style={vars({ "--box": BOXES[n] })} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(n)}>
          <button onFocus={(e) => e.target.matches(":focus-visible") && setOpen(n)} onClick={() => (open === n ? setPick(p) : setOpen(n))} aria-haspopup="dialog">
            <span className="box-in"><Photo name={p.img} alt="" sizes="(min-width: 900px) 30vw, 92vw" /></span>
            <span className="sleeve"><b>{p.name}</b><span>{p.scent}</span><span>{priceOf(p)}</span></span>
          </button>
        </li>
      ))}</ul>
      {pick && <Quick p={pick} close={() => setPick(null)} />}
    </section>
  );
}

const DUEL = imgs("jar-mason_jar", "sachets-floralred", "mould-rose", "diwali-flower_urli1", "sachets-ocean", "mould-pastel_pillar");
/** 3. Two at a time. Keep the one you like. */
export function ThisOrThat() {
  const [pair, setPair] = useState([0, 1]);
  const [round, setRound] = useState(1);
  const [pick, setPick] = useState<Product | null>(null);
  const rounds = DUEL.length - 1;
  const over = round > rounds;
  const [won, setWon] = useState(0);
  const keep = (side: number) => {
    setWon(pair[side]);
    if (round < rounds) setPair(pair.map((x, n) => (n === side ? x : round + 1)));
    setRound(round + 1);
  };
  const again = () => { setPair([0, 1]); setRound(1); };
  const w = DUEL[won];
  return (
    <section className="sc wrap duel" aria-live="polite">
      <div className="sec-head"><h2>{over ? `It’s the ${w.name}` : "This one, or that one?"}</h2><p>{over ? "It beat everything else you saw." : `${round} of ${rounds}. Click the one you’d keep.`}</p></div>
      {over
        ? <div className="duel-won"><Photo name={w.img} alt={w.name} sizes="(min-width: 760px) 45vw, 92vw" /><div><p>{w.scent}</p><p>{priceOf(w)}</p><button className="btn" aria-haspopup="dialog" onClick={() => setPick(w)}>See it</button><button className="btn btn-line" onClick={again}>Play again</button></div></div>
        : <div className="duel-two">{pair.map((x, side) => <button key={x} onClick={() => keep(side)}><Photo name={DUEL[x].img} alt="" sizes="(min-width: 760px) 45vw, 46vw" /><span><b>{DUEL[x].name}</b>{DUEL[x].scent}</span></button>)}</div>}
      {pick && <Quick p={pick} close={() => setPick(null)} />}
    </section>
  );
}

const EVERY = [...SACHETS, ...CANDLES].filter((p, n, all) => all.findIndex((q) => q.img === p.img) === n);
/** The four dearest things the money covers, from different parts of the shop. */
function covers(max: number) {
  const out: Product[] = [];
  for (const p of EVERY.filter((q) => costOf(q) <= max).sort((a, b) => costOf(b) - costOf(a))) if (out.length < 4 && !out.some((q) => q.group === p.group)) out.push(p);
  return out;
}
/** 4. Start from the money. */
export function Price({ look }: { look: string }) {
  const [max, setMax] = useState(300);
  return (
    <section className="sc wrap price">
      <h2>What does <b>{rupees(max)}</b> get you?</h2>
      <input type="range" min={200} max={800} step={50} value={max} aria-label="How much to spend" aria-valuetext={rupees(max)} style={vars({ "--p": `${(max - 200) / 6}%` })} onChange={(e) => setMax(+e.target.value)} />
      <Row list={covers(max)} look={look} />
    </section>
  );
}

/** 5. Only names, very large. The photo appears beside the one you point at. */
export function Names() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Product | null>(null);
  const list = [byImg("sachets-floralred"), byImg("jar-pinkfloral"), byImg("diwali-ladoo_candles"), byImg("mould-pheony"), byImg("sachets-ocean"), byImg("diwali-brass_bloom_urli")];
  return (
    <section className="sc wrap names">
      <h2 className="sr">Products</h2>
      <ul>{list.map((p, n) => (
        <li key={p.key} className={n === i ? "on" : ""}>
          <button onPointerEnter={(e) => e.pointerType === "mouse" && setI(n)} onFocus={() => setI(n)} onClick={() => setPick(p)} aria-haspopup="dialog"><Photo name={p.img} alt="" sizes="6rem" /><b>{p.name}</b><span>{p.scent}<br />{priceOf(p)}</span></button>
        </li>
      ))}</ul>
      <div className="names-pic" aria-hidden="true">{list.map((p, n) => <div key={p.key} className={n === i ? "now" : ""}><Photo name={p.img} alt="" sizes="32vw" /></div>)}</div>
      {pick && <Quick p={pick} close={() => setPick(null)} />}
    </section>
  );
}
