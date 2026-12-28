import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { homePhoto } from "./homePhotos";

const KINDS = [
  { id: "offices", name: "Offices", form: "Corporate gifts", img: "gift-office", alt: "Kraft gift box tied with satin ribbon on dark wood", text: "Candles and wax fresheners, gift packed for your team or your clients." },
  { id: "weddings", name: "Weddings", form: "Wedding favours", img: "gift-wedding", alt: "Long wedding table lit by white candles", text: "Candles for the tables, and small favours for guests to take home." },
  { id: "baby", name: "Baby showers", form: "Baby shower", img: "gift-baby", alt: "Blue and cream baby shower fresheners and teddy tealights", text: "Little prams, booties and teddies in wax, in blue or pink." },
  { id: "festivals", name: "Festivals", form: "Festival gifts", img: "gift-festival", alt: "Orange ladoo candle with silver leaf, in front of its gift box", text: "Ladoo candles with silver leaf, boxed like the real thing." },
];

export default function Gifts() {
  const [i, setI] = useState(0);
  const [count, setCount] = useState(50);
  const k = KINDS[i];
  return (
    <section className="sec wrap split flip gifts" aria-labelledby="gifts-h">
      <div className="plate gifts-pics">{KINDS.map((x, n) => <div key={x.id} className={n === i ? "now" : ""} aria-hidden={n !== i}><img {...homePhoto(x.img)} alt={x.alt} sizes="(min-width: 900px) 46vw, 92vw" loading="lazy" /></div>)}</div>
      <div>
        <h2 id="gifts-h">Gifts by the box, for work and family</h2>
        <div className="filters gifts-tabs" role="group" aria-label="What are the gifts for?">{KINDS.map((x, n) => <button key={x.id} aria-pressed={n === i} onClick={() => setI(n)}>{x.name}</button>)}</div>
        <p className="gifts-text" key={k.id}>{k.text}</p>
        <label className="gifts-count"><span>How many gifts? <b>{count}</b></span><input type="range" min={10} max={500} step={10} value={count} style={{ "--p": `${((count - 10) / 490) * 100}%` } as CSSProperties} onChange={(e) => setCount(+e.target.value)} /></label>
        <Link className="btn" to={`/gifting?for=${encodeURIComponent(k.form)}&count=${count}`}>Ask for a quote for {count}</Link>
      </div>
    </section>
  );
}
