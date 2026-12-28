import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flowerUrl } from "../../flowers";
import { Photo, priceOf, Quick } from "../../parts";
import { byImg } from "../data";

/* PREVIEW ONLY. Five ways to choose by smell. Every scent here is written on the product in our own price list. */

const vars = (v: Record<string, string | number>) => v as CSSProperties;

function Buy({ img, children }: { img: string; children?: string }) {
  const [open, setOpen] = useState(false);
  const p = byImg(img);
  return (
    <>
      <button className="btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>{children ?? `See ${p.name}, ${priceOf(p)}`}</button>
      {open && <Quick p={p} close={() => setOpen(false)} />}
    </>
  );
}

const BOWLS = [
  { name: "Rose", bit: "pressed-rose", img: "sachets-floralred", text: "Rose, peony and jasmine together." },
  { name: "Lavender", bit: "lavender", img: "diwali-brass_bloom_urli", text: "Lavender, poured into a brass urli." },
  { name: "Lemon blossom", bit: "bloom-yellow", img: "sachets-yellow_floral", text: "Lemon blossom and ylang ylang." },
  { name: "Sea salt", bit: "scallop", img: "sachets-beach_shell", text: "Sea salt and driftwood." },
  { name: "Cinnamon", bit: "star-anise", img: "christmas-deer_christmas", text: "Cinnamon and gingerbread." },
  { name: "Vanilla", bit: "bunny-tail", img: "mould-pheony", text: "Vanilla with a little rose." },
  { name: "Amber", bit: "strawflower-red", img: "sachets-red2", text: "Amber rose and patchouli." },
];
/** Where things lie in a bowl: [left %, top %, turn]. */
const HEAP = [[27, 30, 10], [62, 24, 80], [74, 58, 150], [42, 70, 220], [48, 45, 300]];
/** 1. A masala dabba, filled with flowers and spices. */
export function Dabba() {
  const [i, setI] = useState(0);
  const b = BOWLS[i];
  return (
    <section className="sc sc-dabba wrap">
      <div className="dabba" role="group" aria-label="Choose a scent">
        {BOWLS.map((x, n) => (
          <button key={x.name} aria-pressed={n === i} aria-label={x.name} onClick={() => setI(n)} style={vars({ "--a": `${(n - 1) * 60}deg`, "--far": n ? 1 : 0 })}>
            {HEAP.map(([l, t, r], k) => <img key={k} src={flowerUrl(x.bit)} alt="" loading="lazy" draggable={false} style={{ left: `${l}%`, top: `${t}%`, rotate: `${r}deg` }} />)}
          </button>
        ))}
      </div>
      <div className="dabba-text" key={b.name} aria-live="polite">
        <h2>{b.name}</h2><p>{b.text}</p>
        <Photo name={b.img} alt={byImg(b.img).name} sizes="(min-width: 760px) 26vw, 92vw" />
        <Buy img={b.img} />
      </div>
    </section>
  );
}

const MEMORIES = [
  { line: "First rain on a hot road", scent: "Gilli mitti and green tea", img: "diwali-mandala", bg: "#4b5a4a", ink: "#f4f1e2" },
  { line: "Gajra through the car window", scent: "Jasmine", img: "diwali-flower_urli1", bg: "#f2d7a4", ink: "#452610" },
  { line: "Dadi’s wooden cupboard", scent: "Rose and sandalwood", img: "rakshabandhan-bhai", bg: "#e6bfae", ink: "#47201b" },
  { line: "Kesar on the wedding sweets", scent: "Royal saffron", img: "diwali-ladoo_candles", bg: "#e39a3f", ink: "#3a1a06" },
  { line: "Last evening by the sea", scent: "Sea salt and driftwood", img: "sachets-beach_shell", bg: "#c4dbdf", ink: "#17363f" },
  { line: "A baby’s clean blanket", scent: "Cotton and soft musk", img: "sachets-boy_baby", bg: "#d4dcee", ink: "#22305a" },
];
/** 2. Smell told as places people already know. */
export function Memories() {
  const [i, setI] = useState(0);
  const m = MEMORIES[i];
  return (
    <section className="sc sc-mem" style={{ background: m.bg, color: m.ink }}>
      <div className="wrap">
        <h2>What do you want to be reminded of?</h2>
        <ul>{MEMORIES.map((x, n) => <li key={x.line}><button aria-pressed={n === i} onClick={() => setI(n)} onPointerEnter={(e) => e.pointerType === "mouse" && setI(n)}>{x.line}</button></li>)}</ul>
        <div className="mem-card" key={m.line} aria-live="polite"><Photo name={m.img} alt={byImg(m.img).name} sizes="(min-width: 760px) 28vw, 92vw" /><div><b>{m.scent}</b><Buy img={m.img} /></div></div>
      </div>
    </section>
  );
}

const RUBS = [
  { name: "Rose", bits: ["pressed-rose", "strawflower-red"], img: "sachets-floralred", wax: "#e8bfb9" },
  { name: "Sea salt", bits: ["scallop", "cockle-peach"], img: "sachets-beach_shell", wax: "#bccdd6" },
  { name: "Cinnamon", bits: ["orange-half", "star-anise"], img: "christmas-deer_christmas", wax: "#e2bd86" },
  { name: "Lavender", bits: ["lavender", "gypsophila"], img: "diwali-brass_bloom_urli", wax: "#cbbcd6" },
];
function RubCard({ r, all }: { r: (typeof RUBS)[number]; all: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const open = done || all;
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    c.width = c.clientWidth;
    c.height = c.clientHeight;
    g.fillStyle = r.wax;
    g.fillRect(0, 0, c.width, c.height);
    // Faint pour marks, so it reads as wax
    g.strokeStyle = "rgb(255 255 255 / .22)";
    g.lineWidth = 14;
    for (let k = 1; k < 6; k++) {
      g.beginPath();
      g.ellipse(c.width * 0.45, c.height * 0.42, k * c.width * 0.13, k * c.width * 0.11, 0.3, 0, 7);
      g.stroke();
    }
    g.globalCompositeOperation = "destination-out";
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = Math.max(44, c.width * 0.24);
    let last: [number, number] | null = null, far = 0;
    const rub = (e: PointerEvent) => {
      if (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons) return;
      const b = c.getBoundingClientRect();
      const p: [number, number] = [e.clientX - b.left, e.clientY - b.top];
      g.beginPath();
      g.moveTo(...(last ?? p));
      g.lineTo(...p);
      g.stroke();
      if (last) far += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      if (far > c.width * 3.4) setDone(true);
    };
    const lift = () => (last = null);
    c.addEventListener("pointerdown", rub);
    c.addEventListener("pointermove", rub);
    c.addEventListener("pointerleave", lift);
    c.addEventListener("pointerup", lift);
    return () => {
      c.removeEventListener("pointerdown", rub);
      c.removeEventListener("pointermove", rub);
      c.removeEventListener("pointerleave", lift);
      c.removeEventListener("pointerup", lift);
    };
  }, [r]);
  return (
    <li className={open ? "open" : ""}>
      <div className="rub" style={{ background: r.wax }}>{r.bits.map((b, k) => <img key={b} src={flowerUrl(b)} alt="" className={`bit${k}`} />)}<b>{r.name}</b><canvas ref={ref} aria-hidden="true" /></div>
      <Buy img={r.img} />
    </li>
  );
}
/** 3. Rub the wax away to find the smell underneath. */
export function Rub() {
  const [all, setAll] = useState(false);
  return (
    <section className="sc wrap">
      <div className="sec-head"><h2>Rub the wax to find the scent</h2><button className="link" onClick={() => setAll(true)}>Show all four</button></div>
      <ul className="rubs">{RUBS.map((r) => <RubCard key={r.name} r={r} all={all} />)}</ul>
    </section>
  );
}

const GIANTS = [
  { name: "Rose", bit: "pressed-rose", img: "sachets-floralred", bg: "#f0cfd0", ink: "#52161f" },
  { name: "Orange", bit: "orange-half", img: "christmas-christmas_jars", scent: "Cinnamon and gingerbread, set off with dried orange.", label: "Spice", bg: "#efc384", ink: "#472106" },
  { name: "Shell", bit: "scallop", img: "sachets-ocean", label: "Sea", bg: "#bfd9dc", ink: "#13343c" },
  { name: "Leaf", bit: "fern", img: "diwali-mandala", label: "Rain", bg: "#cad6b4", ink: "#26351b" },
];
/** 4. One flower, as large as the screen allows, with the name behind it. */
export function Giant() {
  const [i, setI] = useState(0);
  const g = GIANTS[i];
  const p = byImg(g.img);
  return (
    <section className="sc sc-giant" style={{ background: g.bg, color: g.ink }}>
      <h2 key={g.name}>{g.label ?? g.name}</h2>
      <img key={g.bit} src={flowerUrl(g.bit)} alt="" />
      <div className="giant-foot wrap">
        <div role="group" aria-label="Choose a scent">{GIANTS.map((x, n) => <button key={x.name} aria-pressed={n === i} aria-label={x.label ?? x.name} onClick={() => setI(n)}><img src={flowerUrl(x.bit)} alt="" /></button>)}</div>
        <p aria-live="polite">{p.scent}</p>
        <Buy img={g.img} />
      </div>
    </section>
  );
}

const WEEK = [
  { day: "Monday", mood: "Too many emails", img: "sachets-yellow_floral", bg: "#f3dc94" },
  { day: "Tuesday", mood: "Laundry finally done", img: "sachets-boy_baby", bg: "#ccd7ea" },
  { day: "Wednesday", mood: "It might rain", img: "diwali-mandala", bg: "#c9d3b6" },
  { day: "Thursday", mood: "Early to bed", img: "diwali-brass_bloom_urli", bg: "#d8cbe2" },
  { day: "Friday", mood: "People are coming over", img: "diwali-flower_urli1", bg: "#e9b8a5" },
  { day: "Saturday", mood: "Wish we were at the beach", img: "sachets-beach_shell", bg: "#bcd9da" },
  { day: "Sunday", mood: "Nothing at all", img: "mould-pheony", bg: "#efdcc4" },
];
/** 5. A smell for each day of the week. Opens on today. */
export function Week() {
  const [i, setI] = useState(() => (new Date().getDay() + 6) % 7);
  return (
    <section className="sc wrap">
      <h2>What does today smell of?</h2>
      <ul className="week">{WEEK.map((d, n) => {
        const on = n === i;
        return (
          <li key={d.day} className={on ? "on" : ""} style={{ background: d.bg }}>
            <button className="week-day" aria-expanded={on} onClick={() => setI(n)}>{d.day}</button>
            {on && <div><Photo name={d.img} alt={byImg(d.img).name} sizes="(min-width: 900px) 30vw, 92vw" /><p>{d.mood}.</p><b>{byImg(d.img).scent}</b><Buy img={d.img}>{`See ${byImg(d.img).name}`}</Buy></div>}
          </li>
        );
      })}</ul>
    </section>
  );
}
