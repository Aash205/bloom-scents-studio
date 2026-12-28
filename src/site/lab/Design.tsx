import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Photo } from "../parts";
import { Row } from "./Cards";
import { BRANDS, CARDS, COLOURS, imgs, LETTERS, MIX } from "./data";
import { SCREENS } from "./screens";
import "./lab.css";
import "./screens/screens.css";

/* PREVIEW ONLY. Opens at /design while developing. */

/* ---------- Comparison pages ---------- */

type Pick = "colour" | "letters" | "card";
type Picks = Record<string, string>;
type Setter = (k: string, v: string) => void;
type P = { picks: Picks; set: Setter };
const LISTS = { colour: COLOURS, letters: LETTERS, card: CARDS };

const Option = ({ k, i, picks, set, children }: P & { k: Pick; i: number; children: ReactNode }) => {
  const o = LISTS[k][i];
  const on = picks[k] === o.id;
  return (
    <article className="opt">
      <div className="opt-text">
        <h2>{i + 1}. {o.name}</h2>
        <p>{"from" in o && <strong>{o.from} </strong>}{o.why}</p>
        <button className="btn btn-line" aria-pressed={on} onClick={() => set(k, o.id)}>{on ? "Chosen" : "Choose this"}<span className="sr"> {o.name}</span></button>
      </div>
      {children}
    </article>
  );
};

const SHOW = imgs("sachets-yellow_floral", "sachets-beach_shell", "rakshabandhan-bhai", "sachets-floralred");
const Sample = ({ id }: { id: string }) => (
  <div className="theme" data-palette={id}>
    <Photo name="jar-mason_jar" alt="" sizes="33vw" />
    <div className="theme-words"><h3>Candles and wax fresheners</h3><p>Candles to light. Wax fresheners to hang.</p><span className="btn">Shop candles</span></div>
    <Photo name="sachets-floralred" alt="" sizes="33vw" />
    <div className="theme-block"><h3>Wax fresheners</h3>{SHOW.map((p) => <div key={p.key}><Photo name={p.img} alt="" sizes="22vw" /><span>{p.name}</span></div>)}</div>
  </div>
);

const Colours = (p: P) => (
  <section className="page wrap"><h1>Themes</h1><p className="lead">Six earthy themes, light only. Each has three colours: the page, the words, and one block.</p>
    {COLOURS.map((c, i) => <Option key={c.id} k="colour" i={i} {...p}><Sample id={c.id} /></Option>)}
  </section>
);
const Letters = (p: P) => (
  <section className="page wrap"><h1>Letters</h1><p className="lead">The same words in five pairs. All are light, since you didn’t like the heavy ones.</p>
    {LETTERS.map((l, i) => <Option key={l.id} k="letters" i={i} {...p}><div className="specimen" data-letters={l.id}><p className="big">Fragrance that hangs around</p><p className="mid">Floral Red Romance</p><p>Rose, peony and jasmine. Lasts 2 to 3 months in a closed wardrobe. From ₹199</p></div></Option>)}
  </section>
);
const Cards = (p: P) => (
  <section className="page wrap"><h1>Product cards</h1><p className="lead">The same four products in five designs. The one you choose goes on every shop page. Click any card to open it.</p>
    {CARDS.map((c, i) => <Option key={c.id} k="card" i={i} {...p}><Row list={MIX} look={c.id} /></Option>)}
  </section>
);
const Study = () => (
  <section className="page wrap"><h1>What other candle brands do</h1><p className="lead">I opened ten live websites and read their real colours and fonts. All ten sit on a white or cream page. None has a coloured one.</p>
    <ul className="brands">{BRANDS.map((b) => <li key={b.name}><div className="strip" aria-hidden="true">{b.colours.map((c) => <i key={c} style={{ background: c }} />)}</div><h2>{b.name}</h2><p>{b.place}. {b.type}.</p><p>{b.learn}</p></li>)}</ul>
  </section>
);

/* ---------- The page ---------- */

const VIEWS = [["home", "Opening"], ["letters", "Letters"], ["card", "Cards"], ["study", "Research"]];
const ALL: Record<string, readonly { id: string; name: string }[]> = { ...LISTS, ...Object.fromEntries(SCREENS.map((s) => [s.id, s.options])) };

/** Choices come from the address first, then from last time. */
function start(params: URLSearchParams): Picks {
  let old: Picks = {};
  try {
    old = JSON.parse(localStorage.getItem("su-lab") ?? "{}") ?? {};
  } catch { /* start fresh */ }
  return Object.fromEntries(Object.entries(ALL).map(([k, list]) => {
    const v = params.get(k) ?? old[k];
    return [k, list.some((o) => o.id === v) ? v : list[0].id];
  }));
}

export default function Design() {
  const [params, go] = useSearchParams();
  const view = VIEWS.find(([v]) => v === params.get("see"))?.[0] ?? "home";
  const part = SCREENS.find((s) => s.id === params.get("part")) ?? SCREENS[0];
  const whole = params.get("part") === "whole";
  const [picks, setPicks] = useState<Picks>(() => start(params));
  const [small, setSmall] = useState(false);
  const set: Setter = (k, v) => setPicks((p) => ({ ...p, [k]: v }));
  useEffect(() => {
    localStorage.setItem("su-lab", JSON.stringify(picks));
    const root = document.documentElement;
    const before = root.dataset.palette;
    const mode = root.dataset.theme;
    Object.assign(root.dataset, { palette: picks.colour, letters: picks.letters, lab: "", theme: "light" });
    return () => {
      if (before) root.dataset.palette = before;
      else delete root.dataset.palette;
      if (mode) root.dataset.theme = mode;
      delete root.dataset.letters;
      delete root.dataset.lab;
    };
  }, [picks]);
  useEffect(() => {
    document.title = "Design options | SparkUpp Candles";
  }, []);
  useEffect(() => {
    scrollTo(0, 0);
  }, [view, part.id, whole, picks[part.id]]); // eslint-disable-line react-hooks/exhaustive-deps
  const num = (k: string) => ALL[k].findIndex((o) => o.id === picks[k]) + 1;
  const show = (s: (typeof SCREENS)[number]) => {
    const o = s.options.find((x) => x.id === picks[s.id])!;
    return <o.El key={o.id} look={picks.card} />;
  };
  const now = part.options.find((o) => o.id === picks[part.id])!;
  const p = { picks, set };
  return (
    <>
      {view === "study" ? <Study /> : view === "colour" ? <Colours {...p} /> : view === "letters" ? <Letters {...p} /> : view === "card" ? <Cards {...p} /> : whole ? SCREENS.map(show) : show(part)}
      <aside className={`lab-bar${small ? " small" : ""}`} aria-label="Design options">
        {!small && <>
          <div role="group" aria-label="What to look at">{VIEWS.map(([v, n]) => <button key={v} aria-pressed={v === view} onClick={() => go({ see: v })}>{n}</button>)}</div>
          {view === "home" && SCREENS.length > 1 && <div role="group" aria-label="Part of the home page">{SCREENS.map((s) => <button key={s.id} aria-pressed={!whole && s === part} onClick={() => go({ see: "home", part: s.id })}>{s.name}</button>)}<button aria-pressed={whole} onClick={() => go({ see: "home", part: "whole" })}>Whole page</button></div>}
          {view === "home" && !whole && <><div role="group" aria-label={`${part.name} design`}>{part.options.map((o, i) => <button key={o.id} aria-label={`${i + 1}. ${o.name}`} aria-pressed={o === now} onClick={() => set(part.id, o.id)}>{i + 1}<span>. {o.name}</span></button>)}</div><p className="why">{now.why}</p></>}
          {COLOURS.length > 1 && <div className="dots" role="group" aria-label="Colour">{COLOURS.map((c, i) => <button key={c.id} data-palette={c.id} title={c.name} aria-label={`Colour ${i + 1}, ${c.name}`} aria-pressed={picks.colour === c.id} onClick={() => set("colour", c.id)}><i /></button>)}</div>}
          <p>Your picks: {Object.keys(ALL).map((k) => `${k} ${num(k)}`).join(", ")}</p>
        </>}
        <button className="fold" aria-expanded={!small} onClick={() => setSmall(!small)}>{small ? "Show options" : "Hide this"}</button>
      </aside>
    </>
  );
}
