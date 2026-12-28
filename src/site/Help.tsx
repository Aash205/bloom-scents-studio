import { Fragment, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BURN, DELIVERY } from "./config";
import { Bloom, Buds, Flame, Sprig } from "./Story";

const DEV = import.meta.env.DEV;
/** A blank in config.ts. Shown as a reminder while developing, and never on the published site. */
const Gap = ({ children }: { children: string }) => (DEV ? <mark className="gap">{children}</mark> : null);

const burnLines = BURN.filter((b) => DEV || b.hours);
const burn: ReactNode = (
  <>
    {burnLines.length > 0 && <span className="burn">{burnLines.map((b) => <Fragment key={b.name}><span>{b.name}</span><span>{b.hours || <Gap>add hours</Gap>}</span></Fragment>)}</span>}
    It depends on the size of the candle, and on draughts. Two to three hours at a time gives the best scent.
  </>
);
const fact = (value: string, before: string, gap: string, otherwise: string): ReactNode => value ? `${before} ${value}` : <>{otherwise} <Gap>{gap}</Gap></>;

const TOPICS: { id: string; name: string; list: [string, ReactNode][] }[] = [
  {
    id: "orders", name: "Delivery and orders", list: [
      ["How do I order?", "Add what you like to your bag and send it to us on WhatsApp or Instagram. You don’t pay on the website. We confirm the price, delivery and payment in the chat."],
      ["Where do you deliver?", fact(DELIVERY.areas, "We deliver to", "add your delivery areas", "Send us your area and pincode with the order and we’ll tell you before you pay.")],
      ["What does delivery cost?", fact(DELIVERY.cost, "Delivery is", "add your charges", "It depends on your area and the weight of the parcel. We tell you the exact charge before you pay.")],
      ["When will it arrive?", fact(DELIVERY.time, "Usually", "add your usual number of days", "Everything is made by hand, so we agree a date with you in the chat. Tell us if it’s for a birthday or festival.")],
      ["Can I follow my order?", <>Yes. Keep your order number and use it on the <Link className="link" to="/track">Track order</Link> page, or just ask us on WhatsApp.</>],
    ],
  },
  {
    id: "candles", name: "Burn time and care", list: [
      ["How long will my candle burn?", burn],
      ["How do I burn it evenly?", "The first time, let the wax melt all the way to the edge before you put it out. After that it will melt evenly and won’t tunnel down the middle."],
      ["Do I need to trim the wick?", "Yes, to about half a centimetre each time. A short wick burns cleaner and smokes less."],
      ["Is it safe to leave it lit?", "Never leave a lit candle alone. Keep it on a plate, away from curtains, children and pets, and put it out before the last centimetre of wax."],
    ],
  },
  {
    id: "fresheners", name: "Wax fresheners", list: [
      ["Do I need to light a freshener?", "No. It has no wick. It scents the space around it at room temperature."],
      ["How long does the scent last?", "Usually 2 to 4 months, depending on the design and how open the space is."],
      ["Where should I hang it?", "A closed wardrobe or drawer holds the scent longest. Bookshelves and bathroom hooks work too, away from the shower."],
      ["Can the wax melt in summer?", "Keep it out of direct sun and away from heat. Don’t leave it in a parked car: it can go soft."],
      ["Will it mark my clothes?", "Hang it so it isn’t pressed against fabric, especially silk and light colours."],
    ],
  },
];

/** Drawn in the same hand as the story. The picture changes with the topic. */
const Picture = ({ id }: { id: string }) => (
  <svg className={`help-pic show-${id}`} viewBox="0 0 400 440" aria-hidden="true">
    <defs><clipPath id="hp-arch"><path d="M10 440 V200 A190 190 0 0 1 390 200 V440 Z" /></clipPath></defs>
    <g clipPath="url(#hp-arch)">
      <rect className="arch" width="400" height="440" />
      <g className="hp-fresheners"><g className="hp-swing">
        <path className="hp-cord" d="M200 -20 V124" />
        <rect className="wax" x="140" y="106" width="120" height="228" rx="60" />
        <circle className="hole" cx="200" cy="134" r="7" />
        <g transform="translate(180 196) scale(.74) rotate(-6)"><Sprig /></g>
        <g transform="translate(226 212) scale(.74)"><Buds /></g>
        <g transform="translate(200 278) scale(.86)"><Bloom /></g>
      </g></g>
      <g className="hp-candles">
        <g className="hp-melt"><Flame x={200} y={182} s={1.050} name="hp-flame" /><path className="wick" d="M200 206 V182" /><rect className="pillar" x="142" y="202" width="116" height="260" rx="10" />{[162, 181, 200, 219, 238].map((x) => <path key={x} className="rib" d={`M${x} 214 V460`} />)}</g>
        <ellipse className="hp-plate" cx="200" cy="394" rx="118" ry="17" /><rect className="arch" y="409" width="400" height="40" />
      </g>
      <g className="hp-orders">
        <g className="hp-gift"><rect className="wax" x="164" y="176" width="72" height="130" rx="36" /><g transform="translate(200 236) scale(.6)"><Bloom /></g></g>
        <rect className="hp-box" x="92" y="246" width="216" height="142" rx="6" /><rect className="hp-ribbon" x="188" y="246" width="24" height="142" />
        <g className="hp-lid"><rect className="hp-box-top" x="80" y="214" width="240" height="44" rx="6" /><rect className="hp-ribbon" x="188" y="214" width="24" height="44" /><path className="hp-bow" d="M200 214 C160 166 126 184 138 204 C146 218 180 218 200 214 C240 166 274 184 262 204 C254 218 220 218 200 214" /></g>
      </g>
    </g>
  </svg>
);

export default function Help() {
  const [at, setAt] = useState(0);
  const t = TOPICS[at];
  return (
    <section className="help" aria-labelledby="help-h">
      <div className="wrap help-in">
        <div className="help-side">
          <h2 id="help-h">Before you buy</h2>
          <Picture id={t.id} />
        </div>
        <div>
          <div className="filters help-tabs" role="group" aria-label="Topic">{TOPICS.map((x, n) => <button key={x.id} aria-pressed={n === at} onClick={() => setAt(n)}>{x.name}</button>)}</div>
          <div className="help-list" key={t.id}>{t.list.map(([q, a], n) => <details key={q} name={`help-${t.id}`} open={n === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </div>
    </section>
  );
}
