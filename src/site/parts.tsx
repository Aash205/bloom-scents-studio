import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { CONTACT, SACHET_SIZES } from "./config";
import { photo, type Product } from "./catalogue";
import { candleLine, rupees, useBag } from "./bag";
import { ScentSelect } from "./ScentSelect";
import { Mark } from "./style";
import { whatsappLink } from "./orders";
import { still } from "./look";

const NAV = [
  ["/sachets", "Wax fresheners"],
  ["/candles", "Candles"],
  ["/make", "Make your own"],
  ["/gifting", "Gifting"],
  ["/track", "Track order"],
];

export const Logo = () => (
  <Link to="/" className="logo" aria-label="SparkUpp Candles, home"><Mark small lit /><span>SparkUpp</span></Link>
);

export function Header() {
  const bag = useBag();
  const [open, setOpen] = useState(false);
  const [down, setDown] = useState(false);
  useEffect(() => {
    const f = () => setDown(scrollY > 24);
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  // Opening a fold or turning a tablet can bring back the full menu, so close the small one
  useEffect(() => {
    const wide = matchMedia("(min-width: 901px)"), shut = () => setOpen(false);
    wide.addEventListener("change", shut);
    return () => wide.removeEventListener("change", shut);
  }, []);
  return (
    <header className={`head${down || open ? " solid" : ""}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <div className="wrap head-in">
        <Logo />
        <nav id="nav" className={open ? "open" : ""} aria-label="Main">
          {NAV.map(([to, label]) => <NavLink key={to} to={to} onClick={() => { setOpen(false); scrollTo(0, 0); }}>{label}</NavLink>)}
        </nav>
        <div className="head-end">
          <button className="icon" onClick={bag.open} aria-label={`Open bag, ${bag.count} ${bag.count === 1 ? "item" : "items"}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4zM8.500 8V7a3.500 3.500 0 0 1 7 0v1" /></svg>
            {bag.count > 0 && <b>{bag.count}</b>}
          </button>
          <button className="icon menu" aria-label="Menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={open ? "M5 5l14 14M19 5L5 19" : "M3 8h18M3 16h18"} /></svg>
          </button>
        </div>
      </div>
      {open && <button className="head-dim" tabIndex={-1} aria-hidden="true" onClick={() => setOpen(false)} />}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div className="foot-brand"><Mark lit /><p>SparkUpp</p><small>Fragrance that hangs around</small></div>
        <nav aria-label="Footer">{NAV.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}</nav>
        <address>
          <a href={whatsappLink("Hi SparkUpp!")} target="_blank" rel="noopener">WhatsApp {CONTACT.phoneLabel}</a>
          <a href={`https://www.instagram.com/${CONTACT.instagram}/`} target="_blank" rel="noopener">Instagram @{CONTACT.instagram}</a>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </address>
      </div>
    </footer>
  );
}

/** `plate` puts a cut-out picture on its category tone. */
export function Photo({ name, alt, sizes, eager, plate }: { name: string; alt: string; sizes: string; eager?: boolean; plate?: string }) {
  return <img {...photo(name)} alt={alt} sizes={sizes} loading={eager ? "eager" : "lazy"} decoding="async" data-tone={plate} />;
}

const isSachet = (p: Product) => p.price === undefined && !p.ask;
const CHEAPEST = Math.min(...SACHET_SIZES.map((s) => s.price));

export const priceOf = (p: Product) => (p.ask ? "Ask for the price" : isSachet(p) ? `From ${rupees(CHEAPEST)}` : rupees(p.price!));

export function ProductCard({ p }: { p: Product }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="card">
      <button onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="card-pic sheen" data-tilt><Photo name={p.img} plate={p.group} alt="" sizes="(min-width: 1000px) 24vw, (min-width: 640px) 32vw, 47vw" /></span>
        <span className="card-name">{p.name}</span>
        <span className="card-scent">{p.scent}</span>
        <span className="card-price">{priceOf(p)}</span>
      </button>
      {open && <Quick p={p} close={() => setOpen(false)} />}
    </li>
  );
}

const askLink = (p: Product, scent: string, wish = "") => whatsappLink(`Hi SparkUpp! How much is the ${p.name}?\nScent: ${scent}${wish ? `\nChange: ${wish}` : ""}`);

const sachetLine = (p: Product, sizeId: string) => {
  const s = SACHET_SIZES.find((x) => x.id === sizeId) ?? SACHET_SIZES[0];
  return { key: `${p.key}-${s.id}`, name: p.name, detail: s.label, price: s.price, img: p.img };
};

/** Small card for candles and fresheners: choose fragrance (candles) or size (fresheners) and add without opening anything. */
export function CandleCard({ p }: { p: Product }) {
  const bag = useBag();
  const [open, setOpen] = useState(false);
  const [scent, setScent] = useState(p.scent);
  const [size, setSize] = useState<string>(SACHET_SIZES[0].id);
  const candle = !isSachet(p);
  const chosenSize = SACHET_SIZES.find((x) => x.id === size) ?? SACHET_SIZES[0];
  return (
    <li className="card mini-card">
      <button onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="card-pic sheen" data-tilt><Photo name={p.img} plate={p.group} alt="" sizes="(min-width: 760px) 23vw, 47vw" /></span>
        <span className="card-name">{p.name}</span>
      </button>
      {candle
        ? <ScentSelect own={p.scent} value={scent} onChange={setScent} label={`Fragrance for ${p.name}`} />
        : (
          <select className="scent-select size-select" value={size} onChange={(e) => setSize(e.target.value)} aria-label={`Size for ${p.name}`}>
            {SACHET_SIZES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        )}
      <div className="mini-buy">
        {!p.ask && <span>{candle ? priceOf(p) : rupees(chosenSize.price)}</span>}
        {p.ask
          ? <a href={askLink(p, scent)} target="_blank" rel="noopener" aria-label={`Ask for the price of ${p.name} on WhatsApp`}>Ask for the price</a>
          : <button onClick={() => bag.add(candle ? candleLine(p, scent) : sachetLine(p, size))} aria-label={`Add ${p.name}${candle ? "" : `, ${chosenSize.label}`} to bag`}>Add</button>}
      </div>
      {open && <Quick p={p} from={scent} sizeFrom={size} close={() => setOpen(false)} />}
    </li>
  );
}

/** Product details in a dialog: photo, scent, size and add to bag. */
export function Quick({ p, from, sizeFrom, close }: { p: Product; from?: string; sizeFrom?: string; close: () => void }) {
  const bag = useBag();
  const ref = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState<string>(sizeFrom ?? SACHET_SIZES[0].id);
  useEffect(() => {
    ref.current?.showModal();
    // Start on the window itself, so nothing looks already chosen
    ref.current?.focus();
  }, []);
  const [scent, setScent] = useState(from ?? p.scent);
  const [note, setNote] = useState("");
  const s = SACHET_SIZES.find((x) => x.id === size)!;
  const wish = note.trim();
  const add = () => {
    ref.current?.close();
    bag.add(isSachet(p) ? sachetLine(p, size) : candleLine(p, scent, wish));
  };
  return (
    <dialog ref={ref} className="quick" tabIndex={-1} aria-labelledby="quick-h" onClose={close} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="quick-in">
        <Photo name={p.img} plate={p.group} alt={p.name} sizes="(min-width: 760px) 420px, 100vw" eager />
        <div className="quick-text">
          <h2 id="quick-h">{p.name}</h2>
          {(isSachet(p) || p.lasts) && <dl>
            {isSachet(p) && <div><dt>Scent</dt><dd>{p.scent}</dd></div>}
            {p.lasts && <div><dt>Lasts</dt><dd>{p.lasts.replace("-", " to ")}</dd></div>}
          </dl>}
          {isSachet(p) && (
            <fieldset className="sizes">
              <legend>Size</legend>
              {SACHET_SIZES.map((x) => (
                <label key={x.id}><input type="radio" name="size" checked={size === x.id} onChange={() => setSize(x.id)} /><span>{x.label}</span><span>{rupees(x.price)}</span></label>
              ))}
            </fieldset>
          )}
          {!isSachet(p) && (
            <div className="own">
              <label>Fragrance<ScentSelect own={p.scent} value={scent} onChange={setScent} /></label>
              <label>Another fragrance or change (optional)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} placeholder="Mogra scent, blue wax, a name" /></label>
            </div>
          )}
          {p.ask
            ? <a className="btn wide" href={askLink(p, scent, wish)} target="_blank" rel="noopener">Ask for the price on WhatsApp</a>
            : <button className="btn wide" onClick={add}>Add to bag, {rupees(isSachet(p) ? s.price : p.price!)}</button>}
        </div>
        <button className="icon close" onClick={() => ref.current?.close()} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </div>
    </dialog>
  );
}

export function Filters({ options, value, onChange }: { options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // On a phone the row slides, so bring the chosen button into the middle
  useEffect(() => {
    const el = box.current, b = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && b) el.scrollTo({ left: b.offsetLeft - el.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" });
  }, [value]);
  return (
    <div className="filters" role="group" aria-label="Filter" ref={box}>
      {options.map((o) => <button key={o.id} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>{o.label}</button>)}
    </div>
  );
}

/** Loads a 3D scene only once its box is close to the screen.
    `mount` returns a clean-up function. The fallback stays if 3D is unavailable. */
export function Scene({ mount, className, label, children }: { mount: (el: HTMLElement) => Promise<() => void>; className: string; label?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const fn = useRef(mount);
  useEffect(() => {
    fn.current = mount;
  });
  const [state, setState] = useState<"wait" | "on" | "off">("wait");
  useEffect(() => {
    let gone = false;
    let undo: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fn.current(box.current!)
        .then((u) => (gone ? u() : ((undo = u), setState("on"))))
        .catch((err) => {
          console.warn("3D view unavailable", err);
          if (!gone) setState("off");
        });
    }, { rootMargin: "300px" });
    io.observe(box.current!);
    return () => {
      gone = true;
      io.disconnect();
      undo?.();
    };
  }, []);
  return (
    <div className={`${className} scene scene-${state}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <div ref={box} className="scene-box" />
      {state === "off" && children}
    </div>
  );
}
