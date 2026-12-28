import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CONTACT, ORDERS_URL } from "./config";
import { CANDLE_FILTERS, photo, SACHET_FILTERS } from "./catalogue";
import { Photo } from "./parts";
import Opening from "./Opening";
import Days from "./Days";
import Making from "./Making";
import Help from "./Help";
import { homePhoto } from "./homePhotos";
import Gifts from "./Gifts";
import { rupees } from "./bag";
import { findOrder, instagramLink, myOrders, STAGES, whatsappLink, type Tracked } from "./orders";
import Maker from "./Maker";
import { MessageMaker, Plate } from "./Message";
import Custom from "./Custom";
import Fresheners from "./Fresheners";
import CandleShop from "./CandleShop";

const ABOUT = document.querySelector<HTMLMetaElement>('meta[name="description"]');
const HOME_ABOUT = ABOUT?.content ?? "";

/** The name in the browser tab, and the line Google shows under it. */
export function useTitle(title: string, about = HOME_ABOUT) {
  useEffect(() => {
    document.title = title;
    if (ABOUT) ABOUT.content = about;
  }, [title, about]);
}

/* ---------- Home ---------- */

export function Home() {
  useTitle("SparkUpp Candles | Wax fresheners and hand-poured candles");
  return (
    <>
      <Opening />
      <Days />
      <Making />
      <Gifts />
      <Help />
    </>
  );
}

/* ---------- Shop pages ---------- */

function useFilter(options: { id: string }[]) {
  const [params, set] = useSearchParams();
  const v = params.get("type") ?? "all";
  return [options.some((o) => o.id === v) ? v : "all", (id: string) => set(id === "all" ? {} : { type: id }, { replace: true, preventScrollReset: true })] as const;
}

export function Sachets() {
  useTitle("Wax fresheners | SparkUpp Candles", "Scented wax fresheners set with real dried flowers, shells and spices. Choose small, big or a combo, or design your own.");
  const [f, setF] = useFilter(SACHET_FILTERS);
  return <Fresheners f={f} setF={setF} />;
}

export function Candles() {
  useTitle("Candles | SparkUpp Candles", "Hand-poured jar candles, moulded shapes and sets for Diwali, Christmas, Valentine’s and Raksha Bandhan. Choose the fragrance on any of them.");
  const [f, setF] = useFilter(CANDLE_FILTERS);
  return <CandleShop f={f} setF={setF} />;
}

const MAKES = [
  { id: "freshener", name: "Wax freshener", img: "own-sprig", lead: "Put flowers, coffee beans, shells and letters exactly where you want them." },
  { id: "candle", name: "Candle", img: "c-secret", lead: "Spell your words in the wax, or tell us the candle you have in mind." },
];

export function Make() {
  useTitle("Make your own | SparkUpp Candles", "Design your own wax freshener with flowers, coffee beans, shells and letters, or write a secret message inside a candle.");
  const [params, set] = useSearchParams();
  const candle = params.get("make") === "candle";
  // Once opened, the freshener stays loaded, so switching over and back never loses the design.
  const [opened, setOpened] = useState(!candle);
  const choose = (id: string) => {
    if (id === "freshener") setOpened(true);
    const next = new URLSearchParams(params);
    if (id === "candle") next.set("make", id);
    else next.delete("make");
    set(next, { replace: true, preventScrollReset: true });
  };
  return (
    <>
      <section className="atelier make-page">
        <div className="wrap">
          <div className="make-head">
            <h1>Make your own</h1>
            <p className="lead">{MAKES[+candle].lead}</p>
            <div className="make-pick" role="group" aria-label="What would you like to make?">
              {MAKES.map((m, i) => <button key={m.id} aria-pressed={+candle === i} onClick={() => choose(m.id)}><span><Photo name={m.img} alt="" sizes="96px" /></span>{m.name}</button>)}
            </div>
          </div>
          {(opened || !candle) && <div hidden={candle}><Maker /></div>}
          {candle && <MessageMaker />}
        </div>
      </section>
      {candle && <Custom />}
    </>
  );
}

/* ---------- Gifting ---------- */

const wide = (name: string) => photo(name, [800, 1600]);
const GIFTS = [
  { kind: "Corporate gifts", name: "Offices", img: homePhoto("gift-office"), alt: "Kraft gift box tied with satin ribbon on dark wood", text: "Candles and wax fresheners, gift packed for your team or your clients." },
  { kind: "Wedding favours", name: "Weddings", img: homePhoto("gift-wedding"), alt: "Long wedding table lit by white candles", text: "Candles for the tables, and small favours for guests to take home." },
  { kind: "Baby shower", name: "Baby showers", img: homePhoto("gift-baby"), alt: "Blue and cream baby shower fresheners and teddy tealights", text: "Little prams, booties and teddies in wax, in blue or pink." },
  { kind: "Festival gifts", name: "Festivals", img: homePhoto("gift-festival"), alt: "Orange ladoo candle with silver leaf, in front of its gift box", text: "Ladoo candles with silver leaf, boxed like the real thing." },
  { kind: "Reselling", name: "Reselling", img: wide("fresh-table"), alt: "A table covered in finished wax fresheners", text: "Tell us what you’d like to stock and how many, and we’ll send you a price." },
  { kind: "Something else", name: "Something else", img: wide("candle-hero"), alt: "Red rose pillars and pink glass candles on a sunlit table", text: "Describe it in your own words and we’ll tell you what we can make." },
];

export function Gifting() {
  useTitle("Corporate gifting and bulk orders | SparkUpp Candles", "Candles and wax fresheners in bulk for offices, weddings, baby showers and festivals. Tell us what you need and get a quote on WhatsApp.");
  const [text, setText] = useState("");
  const [params] = useSearchParams();
  const [at, setAt] = useState(() => Math.max(0, GIFTS.findIndex((g) => g.kind === params.get("for"))));
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const msg = ["Hi SparkUpp! I'd like a quote for a bulk order.", "", `For: ${d.kind}`, `How many: ${d.count}`, `Needed by: ${d.date || "Not fixed"}`, `Name: ${d.name}`, ...(d.company ? [`Company: ${d.company}`] : []), ...(d.note ? [`Details: ${d.note}`] : [])].join("\n");
    window.open(whatsappLink(msg), "_blank", "noopener");
    setText(msg);
  };
  return (
    <section className="page page-gifting wrap">
      <h1>Corporate gifting and bulk orders</h1>
      <p className="lead">Tell us what you need and we’ll reply with a quote on WhatsApp.</p>
      <div className="gifting">
        <form onSubmit={send} className="panel">
          <fieldset className="kinds full">
            <legend>What is it for?</legend>
            {GIFTS.map((g, i) => <label key={g.kind}><input type="radio" name="kind" value={g.kind} checked={i === at} onChange={() => setAt(i)} />{g.name}</label>)}
          </fieldset>
          <label>How many pieces?<input name="count" type="number" defaultValue={params.get("count") ?? ""} min={1} inputMode="numeric" required /></label>
          <label>Needed by (optional)<input name="date" type="date" /></label>
          <label>Your name<input name="name" required autoComplete="name" maxLength={80} /></label>
          <label>Company (optional)<input name="company" autoComplete="organization" maxLength={80} /></label>
          <label className="full">What do you have in mind? (optional)<textarea name="note" rows={3} maxLength={600} placeholder="Fresheners with our initials, in gift boxes" /></label>
          <button className="btn full">Ask for a quote on WhatsApp</button>
          {text && <p className="full" role="status">WhatsApp has opened with your request. If it didn’t, <a className="link" href={whatsappLink(text)} target="_blank" rel="noopener">open it here</a>.</p>}
          <small className="full">Prefer email or Instagram? <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or <a href={instagramLink()} target="_blank" rel="noopener">@{CONTACT.instagram}</a></small>
        </form>
        <div className="gift-view">
          {GIFTS.map((g, i) => <img key={g.kind} {...g.img} className={i === at ? "on" : ""} alt={g.alt} aria-hidden={i !== at} sizes="(min-width: 860px) 46vw, 92vw" loading={i === at ? "eager" : "lazy"} />)}
          <p key={at}><b>{GIFTS[at].name}</b>{GIFTS[at].text}</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Track ---------- */

/** What each stage in STAGES means, in the same order. */
const JOURNEY = ["Your message reaches us on WhatsApp or Instagram.", "We agree the price, delivery and payment with you in the chat.", "Your candles and fresheners are poured and decorated by hand.", "Your parcel is packed and on its way.", "Time to light it, or hang it up."];

export function Track() {
  useTitle("Track your order | SparkUpp Candles");
  const [params] = useSearchParams();
  const [id, setId] = useState(params.get("id") ?? "");
  const [last4, setLast4] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "none" | "error">("idle");
  const [order, setOrder] = useState<Tracked | null>(null);
  const mine = myOrders();

  const look = async (e: FormEvent) => {
    e.preventDefault();
    if (!ORDERS_URL) {
      window.open(whatsappLink(`Hi SparkUpp! Where is my order ${id}?`), "_blank", "noopener");
      return;
    }
    setState("busy");
    setOrder(null);
    try {
      const o = await findOrder(id.trim(), last4);
      setOrder(o);
      setState(o ? "idle" : "none");
    } catch {
      setState("error");
    }
  };
  const stage = order ? STAGES.indexOf(order.status) : -1;

  return (
    <section className="page wrap track">
      <div className="duo">
      <div>
      <h1>Track your order</h1>
      <p className="lead">{ORDERS_URL ? "Enter your order number and the last 4 digits of the phone number you gave us." : "Send us your order number on WhatsApp and we'll tell you where it is."}</p>
      <form onSubmit={look} className="panel">
        <label>Order number<input value={id} onChange={(e) => setId(e.target.value.toUpperCase())} required pattern="SU-[A-Z2-9]{6}" title="It looks like SU-ABC234" placeholder="SU-ABC234" autoCapitalize="characters" /></label>
        {ORDERS_URL && <label>Last 4 digits of phone<input value={last4} onChange={(e) => setLast4(e.target.value)} required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} /></label>}
        <button className="btn full" disabled={state === "busy"}>{!ORDERS_URL ? "Ask on WhatsApp" : state === "busy" ? "Looking" : "Find my order"}</button>
      </form>
      <div role="status">
        {state === "none" && <p>We couldn’t find that order. Check the number in your WhatsApp or Instagram message, and the phone digits.</p>}
        {state === "error" && <p>Tracking isn’t answering right now. Try again in a minute, or <a className="link" href={whatsappLink(`Where is my order ${id}?`)} target="_blank" rel="noopener">ask us on WhatsApp</a>.</p>}
        {order && (
          <div className="panel result">
            <h2>{order.status}</h2>
            <p>{order.items}. {rupees(order.total)} before delivery.</p>
            {stage >= 0 && <ol className="stages">{STAGES.map((s, i) => <li key={s} className={i <= stage ? "done" : ""} aria-current={i === stage ? "step" : undefined}>{s}</li>)}</ol>}
            <small>Updated {new Date(order.updated).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</small>
          </div>
        )}
      </div>
      </div>
      <div className="journey">
        <h2>What happens to your order</h2>
        <ol>{STAGES.map((n, i) => <li key={n}><b>{n}</b>{JOURNEY[i]}</li>)}</ol>
      </div>
      </div>
      {mine.length > 0 && (
        <div className="mine">
          <h2>Ordered from this phone or computer</h2>
          <ul>{mine.map((o) => <li key={o.id}><button className="link" onClick={() => setId(o.id)}>{o.id}</button><span>{o.items}</span><span>{rupees(o.total)}</span></li>)}</ul>
        </div>
      )}
    </section>
  );
}

export function Lost() {
  useTitle("Page not found | SparkUpp Candles");
  const [lit, setLit] = useState(false);
  return (
    <section className="page wrap duo">
      <div>
        <h1>This page has burned out</h1>
        <p className="lead">The link is old or mistyped. The candles are still here.</p>
        <div className="lost-do">
          <Link className="btn" to="/candles">Shop candles</Link>
          <Link className="btn btn-line" to="/sachets">Shop wax fresheners</Link>
        </div>
      </div>
      <div className="lost-candle">
        <Plate top="PAGE" bottom="NOT FOUND" lit={lit} sizes="(min-width: 760px) 36rem, 110vw" />
        <button className="chip" aria-pressed={lit} onClick={() => setLit(!lit)}>{lit ? "Blow it out" : "Light it"}</button>
      </div>
    </section>
  );
}
