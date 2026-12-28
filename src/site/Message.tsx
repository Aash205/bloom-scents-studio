import { useState, type CSSProperties } from "react";
import { CANDLES, photo } from "./catalogue";
import { CANDLE_SCENTS } from "./config";
import { rupees, useBag } from "./bag";

const CX = 382, CY = 374, R = 120;
/** Longest line that still fits round the glass. */
const MAX = 11;
const clean = (v: string) => v.toUpperCase().replace(/[^A-Z0-9 &!?♥]/g, "").slice(0, MAX);

/** The real candle seen from above, with letter beads set around the wick. */
export function Plate({ top, bottom, lit, sizes }: { top: string; bottom: string; lit?: boolean; sizes: string }) {
  const beads = [top, bottom].flatMap((line, low) => {
    const t = [...line.trim()];
    const step = Math.min(24, 142 / Math.max(1, t.length - 1));
    const r = Math.min(23, R * Math.sin((step * Math.PI) / 360) * 0.98);
    return t.map((c, i) => ({ c, low, i, r, a: (i - (t.length - 1) / 2) * step }));
  });
  return (
    <span className={`plate-candle${lit ? " lit" : ""}`}>
      <img {...photo("c-plate", [480, 960])} alt="" sizes={sizes} />
      <svg viewBox="0 0 768 768" role="img" aria-label={`Candle with the words ${`${top} ${bottom}`.trim() || "left blank"}`}>
        <defs>
          <radialGradient id="bead" cx=".38" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".62" stopColor="#f7f1e8" /><stop offset="1" stopColor="#cdbba9" /></radialGradient>
          <radialGradient id="glow"><stop offset="0" stopColor="#ffdf9a" stopOpacity=".95" /><stop offset=".3" stopColor="#ffb24d" stopOpacity=".45" /><stop offset="1" stopColor="#ff8a2a" stopOpacity="0" /></radialGradient>
          <linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff9d3c" /><stop offset=".35" stopColor="#ffe9b0" /><stop offset="1" stopColor="#ffb547" /></linearGradient>
        </defs>
        {beads.map((b) => b.c !== " " && (
          <g key={`${b.low}-${b.i}-${b.c}`} transform={`rotate(${b.low ? -b.a : b.a} ${CX} ${CY}) translate(${CX} ${CY + (b.low ? R : -R)})`}>
            <g className="bead" style={{ "--i": b.i + b.low * top.length } as CSSProperties}>
              <circle r={b.r} cx="1.500" cy="4" fill="#6b4a20" opacity=".28" />
              <circle r={b.r} fill="url(#bead)" />
              <text y={b.r * 0.4} fontSize={b.r * 1.15} textAnchor="middle">{b.c}</text>
            </g>
          </g>
        ))}
        <g className="fire">
          <circle className="fire-glow" cx="394" cy="296" r="300" fill="url(#glow)" />
          <g transform="translate(394 320) scale(.62) translate(-394 -322)"><path d="M394 322c-15 0-20-13-17-27 4-19 14-27 18-52 7 24 19 34 20 53 1 15-7 26-21 26z" fill="url(#flame)" /></g>
        </g>
      </svg>
    </span>
  );
}

const IDEAS: [string, string][] = [["Happy", "Birthday"], ["Thank", "You"], ["Marry", "Me ♥"], ["Love you", "Maa"], ["Happy", "Diwali"], ["Best", "Bhai"], ["Happy", "Anniversary"], ["Be my", "Valentine"], ["Good", "Luck"]];
const CANDLE = CANDLES.find((p) => p.img === "c-secret")!;

/** The message candle maker. `className` sets how it sits on the page. */
export function MessageMaker({ className = "" }: { className?: string }) {
  const bag = useBag();
  const [top, setTop] = useState("HAPPY");
  const [bottom, setBottom] = useState("BIRTHDAY");
  const [scent, setScent] = useState("Vanilla");
  const [lit, setLit] = useState(false);
  const words = `${top.trim()} ${bottom.trim()}`.trim();
  return (
    <div className={`message-in ${className}`}>
      <div className="message-stage">
        <Plate top={top} bottom={bottom} lit={lit} sizes="(min-width: 900px) 62vw, (min-width: 550px) 100vw, 34rem" />
        <button className="chip" aria-pressed={lit} onClick={() => setLit(!lit)}>{lit ? "Blow it out" : "Light it"}</button>
      </div>
      <form className="message-form" onSubmit={(e) => {
        e.preventDefault();
        bag.add({ key: `message-${words}-${scent}`, name: "Secret message candle", detail: `“${words}”, ${scent}`, price: CANDLE.price!, img: CANDLE.img });
      }}>
        <h2 id="message-h">Write your own secret message</h2>
        <p>We set your words in the wax, letter by letter. Type them here and see the candle change.</p>
        <div className="message-lines">
          <label>Top line<input value={top} onChange={(e) => setTop(clean(e.target.value))} maxLength={MAX} autoComplete="off" spellCheck={false} required pattern=".*\S.*" title="Type at least one letter" /></label>
          <label>Bottom line<input value={bottom} onChange={(e) => setBottom(clean(e.target.value))} maxLength={MAX} autoComplete="off" spellCheck={false} /></label>
        </div>
        <div className="message-ideas" role="group" aria-label="Ideas">
          {IDEAS.map(([a, b]) => <button type="button" className="chip" key={a + b} aria-pressed={top === clean(a) && bottom === clean(b)} onClick={() => { setTop(clean(a)); setBottom(clean(b)); }}>{a} {b}</button>)}
        </div>
        <label>Scent<select value={scent} onChange={(e) => setScent(e.target.value)}>{CANDLE_SCENTS.map((s) => <option key={s.name}>{s.name}</option>)}</select></label>
        <button className="btn wide">Add to bag, {rupees(CANDLE.price!)}</button>
        <small>Up to {MAX} letters a line. Longer message? <a href="#custom">Write to us</a>.</small>
      </form>
    </div>
  );
}

/** The same maker as a section of the candles page. */
export default function Message() {
  return (
    <section className="atelier message" id="message" aria-labelledby="message-h">
      <MessageMaker className="wrap" />
    </section>
  );
}
