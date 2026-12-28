import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import Hanging, { heroPic } from "../../Hanging";
import { encode, piece, WAXES, cleanWord } from "../../design";
import { flowerUrl } from "../../flowers";
import { still } from "../../look";
import { Photo } from "../../parts";

/* PREVIEW ONLY. Six openings for the home page. */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** 1. Two wardrobe doors carry the headline and open on the fresheners hanging inside. */
export function Wardrobe() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 2600);
    return () => clearTimeout(t);
  }, []);
  return (
    <section className={`op op-robe${open ? " open" : ""}`}>
      <div className="robe-in">
        <Hanging on={open} />
        <div className="robe-text"><p>Real dried flowers in scented wax, made to hang in your wardrobe.</p><Link className="btn" to="/sachets" tabIndex={open ? 0 : -1}>Shop wax fresheners</Link><button className="btn btn-line" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>Close the doors</button></div>
      </div>
      <h1 className="sr">Fragrance that hangs around</h1>
      <div className="robe-door left" aria-hidden="true"><b>Fragrance that</b><i /></div>
      <div className="robe-door right" aria-hidden="true"><b>hangs around</b><i /></div>
      {!open && <button className="btn robe-btn" onClick={() => setOpen(true)}>Open the wardrobe</button>}
    </section>
  );
}

const DARK = [["jar-pinkfloral", "Pink Floral Jar", "/candles?type=jars"], ["diwali-flower_urli1", "Flower Urli", "/candles?type=diwali"], ["mould-rose", "Rose", "/candles?type=shaped"], ["own-strawflower", "Red Strawflower", "/sachets"]];
/** 2. The room is dark. The pointer is the flame. */
export function Candlelight() {
  const box = useRef<HTMLElement>(null);
  const held = useRef(false);
  const [lit, setLit] = useState(false);
  const at = (x: number, y: number) => {
    box.current?.style.setProperty("--mx", `${x}px`);
    box.current?.style.setProperty("--my", `${y}px`);
  };
  useEffect(() => {
    let raf = 0;
    const go = (t: number) => {
      const el = box.current;
      if (!el || held.current) return;
      const w = el.clientWidth, h = el.clientHeight;
      at(w * (0.5 + 0.34 * Math.sin(t / 2600)), h * (0.36 + 0.1 * Math.sin(t / 1700)));
      if (!still()) raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, []);
  const move = (e: PointerEvent) => {
    held.current = true;
    const r = box.current!.getBoundingClientRect();
    at(e.clientX - r.left, e.clientY - r.top);
  };
  return (
    <section className={`op op-dark${lit ? " lit" : ""}`} ref={box} onPointerMove={move} onPointerDown={move}>
      <div className="dark-pics">{DARK.map(([img, name, to]) => <Link key={img} to={to} aria-label={name}><Photo name={img} alt="" sizes="(min-width: 760px) 50vw, 60vw" eager /></Link>)}</div>
      <i className="dark-cover" /><i className="flame" />
      <div className="dark-text"><h1>Every room starts with one flame</h1><button className="btn" aria-pressed={lit} onClick={() => setLit(!lit)}>{lit ? "Turn the lights down" : "Light them all"}</button></div>
    </section>
  );
}

const DAY = [
  { to: 11, id: "morning", line: "Open the wardrobe. Something smells of flowers.", img: "sachets-yellow_floral", name: "Yellow Floral Sunshine", link: "/sachets" },
  { to: 16, id: "noon", line: "Lunch is done. Light something green and quiet.", img: "jar-forest_themed_jar", name: "Forest Jar", link: "/candles?type=jars" },
  { to: 20, id: "evening", line: "Guests in an hour. The urli goes in the middle.", img: "diwali-flower_urli1", name: "Flower Urli", link: "/candles?type=diwali" },
  { to: 24, id: "night", line: "Phone down, lamp off, one jar lit.", img: "jar-mason_jar", name: "Classic Mason Jar", link: "/candles?type=jars" },
];
const clock = (h: number) => (h === 12 ? "12 noon" : `${h % 12 || 12} ${h < 12 ? "in the morning" : h < 17 ? "in the afternoon" : h < 20 ? "in the evening" : "at night"}`);
/** 3. Starts at the visitor's own hour. Drag through the day. */
export function Hours() {
  const [h, setH] = useState(() => { const n = new Date().getHours(); return n < 6 ? 23 : n; });
  const d = DAY.find((x) => h < x.to)!;
  return (
    <section className="op op-day" data-hour={d.id}>
      <div className="day-text">
        <h1>It’s {clock(h)}.</h1>
        <p key={d.id}>{d.line}</p>
        <Link className="btn" to={d.link}>See the {d.name}</Link>
      </div>
      <div className="day-pics">{DAY.map((x) => <div key={x.id} className={x === d ? "now" : ""} aria-hidden={x !== d}><Photo name={x.img} alt={x.name} sizes="(min-width: 760px) 45vw, 92vw" eager /></div>)}</div>
      <label className="day-dial"><span>Move through the day</span><input type="range" min={6} max={23} value={h} aria-valuetext={clock(h)} onChange={(e) => setH(+e.target.value)} /><small aria-hidden="true"><span>6 am</span><span>Noon</span><span>6 pm</span><span>11 pm</span></small></label>
    </section>
  );
}

const PETALS = ["strawflower-red", "gypsophila", "bloom-yellow", "fern", "strawflower-pink", "lavender", "pressed-rose", "bunny-tail", "star-anise", "statice-green", "orange-half", "sprig-red", "scallop", "cardamom"];
/** Spots around the headline, spread evenly and the same on every visit. */
const SPOTS = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out: { x: number; y: number; r: number; s: number; id: string }[] = [];
  for (let n = 0; n < 4000 && out.length < 46; n++) {
    const x = rnd(), y = rnd();
    if (((x - 0.5) / 0.35) ** 2 + ((y - 0.5) / 0.31) ** 2 < 1) continue;
    if (out.some((o) => Math.hypot((o.x - x) * 1.7, o.y - y) < 0.135)) continue;
    out.push({ x, y, r: rnd() * 360, s: 0.8 + rnd() * 0.5, id: PETALS[out.length % PETALS.length] });
  }
  return out;
})();
/** 4. Dried flowers cover the headline, then part. Brush them with the mouse or a finger. */
export function Petals() {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = box.current!;
    const nodes = [...el.querySelectorAll<HTMLElement>(".petal")];
    let w = el.clientWidth, h = el.clientHeight, mx = -999, my = -999, raf = 0;
    const calm = still();
    // On a phone the words fill the width, so the flowers keep above and below them
    const hy = (y: number) => (w > 700 ? y : 0.5 + Math.sign(y - 0.5) * (0.25 + Math.abs(y - 0.5) * 0.52));
    const s = SPOTS.map((p) => ({ x: calm ? p.x * w : w / 2 + (p.x - 0.5) * w * 0.55, y: calm ? hy(p.y) * h : h / 2 + (p.y - 0.5) * h * 0.55, vx: 0, vy: 0, a: p.r, va: 0 }));
    const draw = () => s.forEach((o, i) => (nodes[i].style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -50%) rotate(${o.a.toFixed(1)}deg)`));
    const tick = () => {
      s.forEach((o, i) => {
        const dx = o.x - mx, dy = o.y - my, d = Math.hypot(dx, dy) || 1;
        if (d < 150) {
          const f = ((150 - d) / 150) * 2.6;
          o.vx += (dx / d) * f;
          o.vy += (dy / d) * f;
          o.va += (dx > 0 ? 1 : -1) * f * 0.25;
        }
        o.vx = (o.vx + (SPOTS[i].x * w - o.x) * 0.0022) * 0.93;
        o.vy = (o.vy + (hy(SPOTS[i].y) * h - o.y) * 0.0022) * 0.93;
        o.va *= 0.94;
        o.x += o.vx;
        o.y += o.vy;
        o.a += o.va;
      });
      draw();
      raf = requestAnimationFrame(tick);
    };
    const move = (e: globalThis.PointerEvent) => {
      const r = el.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    const out = () => (mx = my = -999);
    const size = new ResizeObserver(() => {
      w = el.clientWidth;
      h = el.clientHeight;
      if (calm) { s.forEach((o, i) => { o.x = SPOTS[i].x * w; o.y = hy(SPOTS[i].y) * h; }); draw(); }
    });
    size.observe(el);
    draw();
    if (calm) return () => size.disconnect();
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(tick); });
    io.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    el.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      size.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", out);
    };
  }, []);
  return (
    <section className="op op-petals" ref={box}>
      <div aria-hidden="true">{SPOTS.map((p, i) => <img key={i} className="petal" src={flowerUrl(p.id)} alt="" draggable={false} style={vars({ "--s": p.s })} />)}</div>
      <div className="petals-text"><h1>These are the flowers that go in</h1><p>Dried, then pressed by hand into scented wax.</p><Link className="btn" to="/sachets">See them in wax</Link></div>
    </section>
  );
}

/** 5. The headline is a name on letter beads, like the ones pressed into the fresheners. */
export function Beads() {
  const [raw, setRaw] = useState("DIDI");
  const word = cleanWord(raw);
  const design = { shape: "capsule" as const, wax: WAXES[0].hex, pieces: [piece("flower", "fern", 0.06, -0.06, 0.62, -0.35), piece("flower", "pressed-rose", -0.04, -0.58, 0.5), ...(word ? [piece("word", word, 0, 0.4, Math.min(0.21, 0.86 / word.length))] : [])] };
  const n = Math.max(raw.length, 1);
  return (
    <section className="op op-beads">
      <h1>Whose name goes on it?</h1>
      <label className="beads">
        <span className="sr">Type a name, up to 8 letters</span>
        <input value={raw} maxLength={8} autoComplete="off" spellCheck={false} onChange={(e) => setRaw(e.target.value.replace(/[^a-z0-9 ]/gi, "").toUpperCase())} />
        <span className="bead-row" aria-hidden="true" style={vars({ "--n": n })}>
          <svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d="M0 1Q50 27 100 1" vectorEffect="non-scaling-stroke" /></svg>
          {[...raw].map((c, i) => { const t = (i + 0.5) / n - 0.5; return <b key={`${i}${c}`} style={vars({ "--t": t, "--drop": 1 - 4 * (t * 0.72) ** 2 })}>{c}</b>; })}
        </span>
      </label>
      <p>Click the beads and type. Then choose the flowers and the scent.</p>
      <Link className="btn" to={`/make?d=${encode(design)}`}>{word ? `Make one for ${word}` : "Make your own"}</Link>
    </section>
  );
}

const PULLS = [
  { id: "blush", ratio: 492 / 1044, name: "Pink Baby’s Breath", text: "Pink baby’s breath, lavender and a pink strawflower." },
  { id: "strawflower", ratio: 488 / 1044, name: "Red Strawflower", text: "A deep red strawflower with green sprigs and lavender." },
  { id: "spice", ratio: 542 / 1044, name: "Star Anise and Cardamom", text: "Whole spices from the kitchen, set in cream wax." },
  { id: "bunny", ratio: 547 / 1044, name: "Bunny Tail", text: "Soft bunny tail grass in a six-sided tablet." },
];
/** 6. One freshener on a long cord, like a lamp pull. Pull it and the whole screen changes. */
export function Pull() {
  const [i, setI] = useState(0);
  const [y, setY] = useState(0);
  const from = useRef<number | null>(null);
  const p = PULLS[i];
  const next = () => { setI((i + 1) % PULLS.length); setY(0); };
  const end = () => { if (from.current === null) return; from.current = null; if (y > 70) next(); else setY(0); };
  return (
    <section className="op op-pull" data-pull={p.id}>
      <div className="pull-left"><h1>Pull for another</h1><button className="btn btn-line" onClick={next}>Pull the cord</button></div>
      <div className={`pull-mid${y === 0 ? " free" : ""}`} style={vars({ "--y": `${y}px`, "--ratio": p.ratio })}
        onPointerDown={(e) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => from.current !== null && setY(Math.max(0, Math.min(120, e.clientY - from.current)))}
        onPointerUp={end} onPointerCancel={end}>
        <div key={p.id}><i style={{ backgroundImage: `url(${heroPic("twine")})` }} /><img src={heroPic(p.id)} alt={p.name} draggable={false} /></div>
      </div>
      <div className="pull-right" key={p.id}><h2>{p.name}</h2><p>{p.text}</p><Link className="btn" to="/sachets">Shop wax fresheners</Link></div>
    </section>
  );
}
