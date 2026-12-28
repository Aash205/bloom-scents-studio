import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { photo, SACHET_FILTERS, SACHETS, SHELF, type Product } from "./catalogue";
import { CandleCard, Filters } from "./parts";
import { BACKS, LOOKS } from "./design";
import { still, useArrive, useTilt } from "./look";
import Maker from "./Maker";
import Mini from "./Mini";

const PIECES = LOOKS.map((l) => l.make());
const SHOW = [0, 2, 3, 4, 1, 5];

const toMaker = (e: MouseEvent) => {
  e.preventDefault();
  document.getElementById("make")?.scrollIntoView({ behavior: still() ? "auto" : "smooth" });
};

/** The way in to the designer: a freshener that keeps being made in a new style. */
function Door() {
  const box = useRef<HTMLAnchorElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still()) return;
    let on = true;
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting));
    io.observe(box.current!);
    const t = setInterval(() => on && !document.hidden && setN((v) => (v + 1) % SHOW.length), 4200);
    return () => {
      io.disconnect();
      clearInterval(t);
    };
  }, []);
  const look = LOOKS[SHOW[n]];
  const back = BACKS.find((b) => b.id === look.back)!;
  return (
    <a className="door" href="#make" onClick={toMaker} ref={box}>
      {BACKS.map((b) => <i key={b.id} className={b === back ? "on" : ""} style={{ background: `radial-gradient(90% 80% at 62% 35%, ${b.from}, ${b.to})` }} />)}
      <span className="door-pic" key={n}><Mini look={look} pieces={PIECES[SHOW[n]]} build cord /></span>
      <span className="door-text">
        <strong>Make your own</strong>
        <span>Pick the shape, wax and scent, then place the flowers, beans, shells and letters yourself.</span>
        <b className="btn">Start designing</b>
      </span>
    </a>
  );
}

const Shelf = ({ items, label }: { items: Product[]; label: string }) => {
  const grid = useRef<HTMLUListElement>(null);
  useTilt(grid);
  return <ul className="shelf small" ref={grid} aria-label={label}>{items.map((p) => <CandleCard key={p.key} p={p} />)}</ul>;
};

export default function Fresheners({ f, setF }: { f: string; setF: (id: string) => void }) {
  const all = f === "all";
  useArrive(!all);
  const items = all ? SACHETS : SACHETS.filter((p) => p.group === f);
  const first = all ? items.slice(0, SHELF.first) : items;
  const rest = all ? items.slice(SHELF.first) : [];
  const table = photo("fresh-table", [800, 1600]);
  return (
    <>
      <section className="wrap fresh-top">
        <div className="fresh-hero">
          <img {...table} alt="A table covered in finished wax fresheners, each decorated with different dried flowers" sizes="(min-width: 900px) 62vw, 100vw" />
          <div>
            <h1>Wax fresheners</h1>
            <p>Scented wax with real dried flowers. Choose small, big, or a combo.</p>
          </div>
        </div>
        <Door />
      </section>

      <section className="wrap fresh-shop" id="shop" aria-label="Ready-made fresheners">
        <div className="fresh-bar">
          <Filters options={SACHET_FILTERS} value={f} onChange={setF} />
          <a className="link" href="#make" onClick={toMaker}>Make your own</a>
        </div>
        <Shelf key={f} items={first} label="Fresheners" />
      </section>

      <section className="atelier" id="make" aria-labelledby="make-h">
        <div className="wrap">
          <div className="atelier-head">
            <h2 id="make-h">Make your own freshener</h2>
            <p>Start from an idea or a blank piece of wax. Drag things around until it looks right.</p>
          </div>
          <Maker />
        </div>
      </section>

      {rest.length > 0 && (
        <section className="wrap fresh-shop fresh-more">
          <h2>More ready-made</h2>
          <Shelf items={rest} label="More fresheners" />
        </section>
      )}

      <section className="wrap fresh-gift">
        <img {...photo("fresh-box", [800, 1400])} alt="Two fresheners among pink paper ribbon, with kraft gift boxes that have a clear window" sizes="(min-width: 900px) 58vw, 100vw" loading="lazy" />
        <div>
          <h2>Giving a few away?</h2>
          <p>We make fresheners in bulk for weddings, baby showers, offices and festivals.</p>
          <Link className="btn" to="/gifting?for=Wedding favours">Ask for a quote</Link>
        </div>
      </section>
    </>
  );
}
