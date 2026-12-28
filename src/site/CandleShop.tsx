import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { sendNote, whatsappLink } from "./orders";
import { CANDLE_FILTERS, candlesIn, photo, type Product } from "./catalogue";
import { CandleCard, Filters } from "./parts";
import { still, useArrive, useTilt } from "./look";
import Custom from "./Custom";
import Message, { Plate } from "./Message";

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: still() ? "auto" : "smooth" });

const SAYS: [string, string][] = [["HAPPY", "BIRTHDAY"], ["MARRY", "ME ♥"], ["THANK", "YOU"], ["LOVE YOU", "MAA"]];

/** The way in to the message maker: the same candle, with a new message every few seconds. */
function Door() {
  const box = useRef<HTMLAnchorElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (still()) return;
    let on = true;
    const io = new IntersectionObserver(([e]) => (on = e.isIntersecting));
    io.observe(box.current!);
    const t = setInterval(() => on && !document.hidden && setN((v) => (v + 1) % SAYS.length), 4200);
    return () => {
      io.disconnect();
      clearInterval(t);
    };
  }, []);
  return (
    <a className="door say-door" href="#message" ref={box} onClick={(e: MouseEvent) => { e.preventDefault(); go("message"); }}>
      <Plate top={SAYS[n][0]} bottom={SAYS[n][1]} lit sizes="(min-width: 900px) 48vw, (min-width: 620px) 60vw, 100vw" />
      <span className="door-text">
        <strong>Write a secret message</strong>
        <span>Your words, set in the wax with letter beads.</span>
        <b className="btn">Write yours</b>
      </span>
    </a>
  );
}

function Row({ id, title, max, setF }: { id: string; title: string; max: number; setF: (id: string) => void }) {
  const items = candlesIn(id);
  return (
    <section className="candle-row" aria-labelledby={`row-${id}`}>
      <header>
        <h2 id={`row-${id}`}>{title}</h2>
        {items.length > max && <button className="link" onClick={() => setF(id)}>See all {items.length}<span className="sr"> in {title}</span></button>}
      </header>
      <Shelf items={items.slice(0, max)} label={title} />
    </section>
  );
}

function Shelf({ items, label }: { items: Product[]; label: string }) {
  const grid = useRef<HTMLUListElement>(null);
  useTilt(grid);
  return <ul className="shelf small" ref={grid} aria-label={label}>{items.map((p) => <CandleCard key={p.key} p={p} />)}</ul>;
}

function Bulk() {
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setSent(sendNote(e, `Bulk order: ${d.for}`, `Hi SparkUpp! I'd like to order in bulk.\n\nFor: ${d.for}\nDetails: ${d.details}`));
  };
  return (
    <section className="wrap candle-bulk" aria-labelledby="bulk-h">
      <img {...photo("bulk-tins", [560, 1120])} alt="Patterned tin candles stacked in a pyramid" sizes="(min-width: 900px) 40vw, 90vw" loading="lazy" />
      <form onSubmit={send}>
        <h2 id="bulk-h">Order in bulk</h2>
        <p>We can match the scent, colour and label to your event.</p>
        <label>What is it for?<select name="for"><option>Wedding favours</option><option>Corporate gifts</option><option>Festival gifts</option><option>Baby shower</option><option>Reselling</option><option>Something else</option></select></label>
        <label>Tell us what you need<textarea name="details" rows={3} maxLength={600} required placeholder="About 50 rose tealights for a wedding in February" /></label>
        <div className="bulk-send">
          <button className="btn">Write on WhatsApp</button>
          <button className="btn btn-line" value="email">Send an email</button>
        </div>
        {sent && <p role="status">WhatsApp has opened with your message. If it didn’t, <a className="link" href={whatsappLink(sent)} target="_blank" rel="noopener">open it here</a>.</p>}
      </form>
    </section>
  );
}

const FESTIVE: [string, string][] = [["valentine", "Valentine’s"], ["diwali", "Diwali"], ["christmas", "Christmas"], ["rakhi", "Raksha Bandhan"], ["wizard", "Harry Potter"]];

export default function CandleShop({ f, setF }: { f: string; setF: (id: string) => void }) {
  const see = (id: string) => {
    setF(id);
    requestAnimationFrame(() => document.getElementById("shop")?.scrollIntoView());
  };
  const all = f === "all";
  useArrive(!all);
  return (
    <>
      <section className="wrap fresh-top candle-top">
        <div className="fresh-hero">
          <img {...photo("candle-hero", [800, 1600])} alt="Red rose pillars, pink glass candles and wax hearts scattered across a sunlit table" sizes="(min-width: 900px) 62vw, 100vw" />
          <div>
            <h1>Candles</h1>
            <p>Jars, moulded shapes and festival sets, poured by hand. Choose the fragrance on any of them.</p>
          </div>
        </div>
        <Door />
      </section>

      <div className="wrap fresh-shop" id="shop">
        <div className="fresh-bar">
          <Filters options={CANDLE_FILTERS} value={f} onChange={setF} />
          <a className="link" href="#custom" onClick={(e) => { e.preventDefault(); go("custom"); }}>Write to us</a>
        </div>
        {all
          ? <><Row id="jars" title="Jars" max={8} setF={see} /><Row id="shaped" title="Moulded" max={8} setF={see} /></>
          : <Shelf key={f} items={candlesIn(f)} label={CANDLE_FILTERS.find((o) => o.id === f)!.label} />}
      </div>

      {all && (
        <div className="fest">
          <div className="wrap">{FESTIVE.map(([id, title]) => <Row key={id} id={id} title={title} max={4} setF={see} />)}</div>
        </div>
      )}
      <Message />
      <Custom />
      <Bulk />
    </>
  );
}
