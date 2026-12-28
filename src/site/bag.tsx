import { createContext, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CONTACT } from "./config";
import { photo, type Product } from "./catalogue";
import { ScentSelect } from "./ScentSelect";
import { instagramLink, newOrderId, orderText, rememberOrder, saveOrder, whatsappLink, type Customer } from "./orders";

export type Line = { key: string; name: string; detail: string; price: number; qty: number; img?: string; /** Small picture of a custom sachet. */ thumb?: string; /** Opens a custom sachet exactly as designed. */ link?: string; /** Candles only: the scent can still be changed in the bag. */ candle?: { id: string; own: string; scent: string; wish: string } };

/** A candle as a bag line. The same candle in two scents makes two lines. */
export const candleLine = (p: Product, scent: string, wish = ""): Omit<Line, "qty"> => lineFor({ name: p.name, price: p.price!, img: p.img, candle: { id: p.key, own: p.scent, scent, wish } });
const lineFor = <T extends Pick<Line, "candle">>(l: T) => {
  const { id, scent, wish } = l.candle!;
  return { ...l, key: [id, scent, wish].filter(Boolean).join("|"), detail: wish ? `${scent}. Change: ${wish}` : scent };
};

type Bag = { lines: Line[]; count: number; total: number; add: (l: Omit<Line, "qty">) => void; setQty: (key: string, qty: number) => void; setScent: (key: string, scent: string) => void; clear: () => void; open: () => void };
const Ctx = createContext<Bag>(null!);
export const useBag = () => useContext(Ctx);

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const load = (): Line[] => {
  try {
    const v = JSON.parse(localStorage.getItem("su-bag") ?? "[]");
    return Array.isArray(v) ? v.filter((l) => l?.key && l.qty > 0 && typeof l.price === "number") : [];
  } catch {
    return [];
  }
};

export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>(load);
  const [said, setSaid] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => localStorage.setItem("su-bag", JSON.stringify(lines)), [lines]);

  const bag = useMemo<Bag>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      total: lines.reduce((n, l) => n + l.qty * l.price, 0),
      add: (l) => {
        setLines((cur) => (cur.some((c) => c.key === l.key) ? cur.map((c) => (c.key === l.key ? { ...c, qty: Math.min(99, c.qty + 1) } : c)) : [...cur, { ...l, qty: 1 }]));
        setSaid(`${l.name} added to your bag`);
        dialog.current?.showModal();
      },
      setQty: (key, qty) => setLines((cur) => (qty < 1 ? cur.filter((c) => c.key !== key) : cur.map((c) => (c.key === key ? { ...c, qty: Math.min(99, qty) } : c)))),
      setScent: (key, scent) => setLines((cur) => {
        const old = cur.find((c) => c.key === key);
        if (!old?.candle) return cur;
        const next = lineFor({ ...old, candle: { ...old.candle, scent } });
        const twin = cur.find((c) => c.key === next.key && c !== old);
        return twin ? cur.filter((c) => c !== old).map((c) => (c === twin ? { ...c, qty: Math.min(99, c.qty + old.qty) } : c)) : cur.map((c) => (c === old ? next : c));
      }),
      clear: () => setLines([]),
      open: () => dialog.current?.showModal(),
    }),
    [lines],
  );

  return (
    <Ctx.Provider value={bag}>
      {children}
      <p className="sr" role="status">{said}</p>
      <dialog ref={dialog} className="bag" aria-label="Your bag" onClick={(e) => e.target === dialog.current && dialog.current?.close()}>
        <BagPanel close={() => dialog.current?.close()} />
      </dialog>
    </Ctx.Provider>
  );
}

function BagPanel({ close }: { close: () => void }) {
  const bag = useBag();
  const [sent, setSent] = useState<{ id: string; via: string; text: string; copied: boolean; tracked: boolean } | null>(null);

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const via = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)?.value === "instagram" ? "instagram" : "whatsapp";
    const data = Object.fromEntries(new FormData(e.currentTarget)) as unknown as Customer;
    const id = newOrderId();
    const text = orderText(id, bag.lines, bag.total, data);
    // Open the chat inside the click itself, or phones block it as a pop-up.
    window.open(via === "whatsapp" ? whatsappLink(text) : instagramLink(), "_blank", "noopener");
    const copied = via === "instagram" && !!navigator.clipboard;
    if (copied) navigator.clipboard.writeText(text).catch(() => setSent((s) => s && { ...s, copied: false }));
    const tracked = saveOrder(id, via, bag.lines, bag.total, data);
    rememberOrder({ id, total: bag.total, items: bag.lines.map((l) => `${l.qty} × ${l.name}`).join(", ") });
    setSent({ id, via, text, copied, tracked });
    bag.clear();
  };

  const head = (title: string) => (
    <header>
      <h2>{title}</h2>
      <button className="x" onClick={() => { close(); setSent(null); }} aria-label="Close bag">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
      </button>
    </header>
  );

  if (sent && !bag.lines.length)
    return (
      <div className="bag-in">
        {head("One last step")}
        <p>
          {sent.via === "whatsapp"
            ? "WhatsApp has opened with your order written out. Press send there and we'll reply to confirm."
            : sent.copied
              ? `Your order is copied. Paste it into the Instagram chat with @${CONTACT.instagram} and press send.`
              : `Copy the order below into the Instagram chat with @${CONTACT.instagram}.`}
        </p>
        <p className="order-id"><span>Order number</span><b>{sent.id}</b></p>
        <textarea readOnly rows={8} value={sent.text} aria-label="Your order message" onFocus={(e) => e.target.select()} />
        <a className="btn" href={sent.via === "whatsapp" ? whatsappLink(sent.text) : instagramLink()} target="_blank" rel="noopener">
          Open {sent.via === "whatsapp" ? "WhatsApp" : "Instagram"} again
        </a>
        {sent.tracked && <Link className="link" to={`/track?id=${sent.id}`} onClick={close}>Track this order</Link>}
      </div>
    );

  if (!bag.lines.length)
    return (
      <div className="bag-in">
        {head("Your bag")}
        <p>Nothing in here yet. Wax fresheners are a good place to start.</p>
        <Link className="btn" to="/sachets" onClick={close}>Shop fresheners</Link>
      </div>
    );

  return (
    <div className="bag-in">
      {head("Your bag")}
      <ul className="lines">
        {bag.lines.map((l) => (
          <li key={l.key}>
            <img src={l.thumb ?? (l.img ? photo(l.img).src : undefined)} alt="" width="72" height="90" />
            <div>
              <b>{l.name}</b>
              {l.candle ? <><ScentSelect own={l.candle.own} value={l.candle.scent} onChange={(v) => bag.setScent(l.key, v)} label={`Fragrance for ${l.name}`} />{l.candle.wish && <small>{l.candle.wish}</small>}</> : <small>{l.detail}</small>}
              <span className="qty">
                <button onClick={() => bag.setQty(l.key, l.qty - 1)} aria-label={`Remove one ${l.name}`}>−</button>
                <span aria-label="Quantity">{l.qty}</span>
                <button onClick={() => bag.setQty(l.key, l.qty + 1)} aria-label={`Add one more ${l.name}`}>+</button>
              </span>
            </div>
            <span>{rupees(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="total"><span>Total before delivery</span><b>{rupees(bag.total)}</b></p>
      <form onSubmit={send}>
        <label>Name<input name="name" required maxLength={80} autoComplete="name" /></label>
        <label>Phone<input name="phone" required type="tel" inputMode="tel" pattern="[0-9+ \(\)\-]{10,17}" title="A phone number with at least 10 digits" autoComplete="tel" /></label>
        <label>Area and pincode<input name="area" required maxLength={160} autoComplete="street-address" /></label>
        <label>Anything we should know? (optional)<textarea name="note" rows={2} maxLength={400} /></label>
        <button className="btn" value="whatsapp">Order on WhatsApp</button>
        <button className="btn btn-2" value="instagram">Order on Instagram</button>
        <small>You don’t pay here. We'll confirm price, delivery and payment in the chat.</small>
      </form>
    </div>
  );
}
