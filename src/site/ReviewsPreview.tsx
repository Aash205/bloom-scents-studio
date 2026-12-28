import { useState, type CSSProperties } from "react";
import { SACHETS, CANDLES, type Product } from "./catalogue";
import { Photo } from "./parts";
import "./reviews-preview.css";

/* PREVIEW ONLY. Shown inside /preview while developing and is left out of the published site.
   Every review below is a placeholder. Replace with real messages, shared with permission. */

type Review = { text: string; who: string; product: Product };
const item = (name: string) => [...SACHETS, ...CANDLES].find((p) => p.name === name)!;
const who = "Customer name, city";
const REVIEWS: Review[] = [
  { product: item("Red Strawflower"), who, text: "[Sample] A real customer message goes here. Two or three sentences about the scent and where they hung it works best." },
  { product: item("Bhai Sachet"), who, text: "[Sample] A short message goes here." },
  { product: item("Peony"), who, text: "[Sample] A message about a gift goes here. Who it was for, and what they said when they opened it." },
  { product: item("Star Anise and Cardamom"), who, text: "[Sample] A message about how long the scent lasted goes here." },
  { product: item("Ocean Mist Calm"), who, text: "[Sample] A longer message goes here. It could mention the packing, how quickly the order arrived, and which one they plan to buy next." },
];

function Focus() {
  const [i, setI] = useState(0);
  const r = REVIEWS[i];
  const go = (d: number) => setI((i + d + REVIEWS.length) % REVIEWS.length);
  return (
    <section className="sec wrap rv-focus" aria-labelledby="rv-a">
      <div className="rv-pic"><Photo name={r.product.img} plate={r.product.group} alt={r.product.name} sizes="(min-width: 760px) 36vw, 92vw" eager /></div>
      <div>
        <h2 id="rv-a">Kind words</h2>
        <div aria-live="polite">
          <figure key={i}>
            <blockquote>{r.text}</blockquote>
            <figcaption>{r.who}<span>Bought {r.product.name}</span></figcaption>
          </figure>
        </div>
        <div className="rv-nav">
          <button className="icon" onClick={() => go(-1)} aria-label="Previous review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
          <span>{i + 1} of {REVIEWS.length}</span>
          <button className="icon" onClick={() => go(1)} aria-label="Next review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
        </div>
      </div>
    </section>
  );
}

function Board() {
  const note = (r: Review) => <figure className="rv-note"><blockquote>{r.text}</blockquote><figcaption>{r.who}</figcaption></figure>;
  const pic = (r: Review) => <Photo name={r.product.img} plate={r.product.group} alt={r.product.name} sizes="(min-width: 760px) 26vw, 46vw" />;
  const [a, b, c, d, e] = REVIEWS;
  return (
    <section className="sec wrap" aria-labelledby="rv-b">
      <div className="sec-head"><h2 id="rv-b">Notes from our customers</h2></div>
      <div className="rv-board">
        <div>{pic(a)}{note(b)}</div>
        <div>{note(e)}{pic(c)}</div>
        <div>{pic(d)}{note(c)}</div>
      </div>
    </section>
  );
}

function Tags() {
  return (
    <section className="sec wrap" aria-labelledby="rv-c">
      <div className="sec-head"><h2 id="rv-c">Hanging in happy homes</h2></div>
      <ul className="rv-tags" tabIndex={0} aria-label="Customer reviews, scrolls sideways">
        {REVIEWS.map((r, i) => (
          <li key={i} style={{ "--drop": `${[1.5, 3.5, 2, 4, 2.5][i]}rem` } as CSSProperties}>
            <figure>
              <Photo name={r.product.img} plate={r.product.group} alt={r.product.name} sizes="6rem" />
              <blockquote>{r.text}</blockquote>
              <figcaption>{r.who}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ReviewsPreview() {
  return (
    <div className="rv">
      <p className="wrap rv-label">Version A: one at a time</p>
      <Focus />
      <p className="wrap rv-label">Version B: pinboard</p>
      <Board />
      <p className="wrap rv-label">Version C: hanging tags</p>
      <Tags />
    </div>
  );
}
