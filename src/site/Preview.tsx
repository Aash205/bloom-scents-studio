import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SACHETS } from "./catalogue";
import { SACHET_SIZES } from "./config";
import { Photo, ProductCard } from "./parts";
import { rupees, useBag } from "./bag";
import { heroPic } from "./Hanging";
import ReviewsPreview from "./ReviewsPreview";
import "./preview.css";

/* PREVIEW ONLY. Opens at /preview while developing and is left out of the published site. */

const P = SACHETS.find((s) => s.name === "Red Strawflower")!;
const MORE = SACHETS.filter((s) => s.group === P.group && s !== P).slice(0, 4);

function Buy() {
  const bag = useBag();
  const [size, setSize] = useState<string>(SACHET_SIZES[0].id);
  const s = SACHET_SIZES.find((x) => x.id === size)!;
  return (
    <div className="pv-buy">
      <fieldset className="sizes">
        <legend>Size</legend>
        {SACHET_SIZES.map((x) => (
          <label key={x.id}><input type="radio" name="pv-size" checked={size === x.id} onChange={() => setSize(x.id)} /><span>{x.label}</span><span>{rupees(x.price)}</span></label>
        ))}
      </fieldset>
      <button className="btn wide" onClick={() => bag.add({ key: `${P.key}-${size}`, name: P.name, detail: s.label, price: s.price, img: P.img })}>Add to bag, {rupees(s.price)}</button>
    </div>
  );
}

const INFO = [
  ["Scent", "Scent of your choice. It lasts 2 to 4 months, depending on how open the space is."],
  ["What it’s made of", "Soy wax and beeswax, set by hand with a real dried strawflower, green sprigs and lavender."],
  ["Where to hang it", "A closed wardrobe or drawer holds the scent longest. Keep it out of direct sun and away from heat."],
];
const Folds = () => <div className="pv-folds faq">{INFO.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>;
const More = () => (
  <section className="sec wrap" aria-labelledby="pv-more">
    <div className="sec-head"><h2 id="pv-more">More with flowers and spice</h2></div>
    <ul className="grid four">{MORE.map((p) => <ProductCard key={p.key} p={p} />)}</ul>
  </section>
);
const intro = "A deep red strawflower with green sprigs and lavender, set by hand in scented wax.";

/** 1: the sachet hangs in the middle, like the home page. */
const Hanging = () => (
  <>
    <section className="wrap pv-hang">
      <div><h1>{P.name}</h1><p className="lead">{intro}</p></div>
      <img src={heroPic("strawflower")} alt="Capsule sachet with a deep red strawflower" />
      <Buy />
    </section>
    <section className="sec wrap pv-three">{INFO.map(([q, a]) => <div key={q}><h2>{q}</h2><p>{a}</p></div>)}</section>
    <More />
  </>
);

/** 2: one large picture, everything you need beside it. */
const Beside = () => (
  <>
    <section className="wrap pv-beside">
      <Photo name={P.img} plate={P.group} alt="Capsule sachet with a deep red strawflower" sizes="(min-width: 760px) 50vw, 92vw" eager />
      <div><h1>{P.name}</h1><p className="lead">{intro}</p><Buy /><Folds /></div>
    </section>
    <More />
  </>
);

/** 3: a slow story: big name, the flowers inside, then the choice of size. */
const Story = () => (
  <>
    <section className="wrap">
      <div className="pv-banner" data-tone={P.group}>
        <h1>{P.name}</h1>
        <img src={heroPic("strawflower")} alt="Capsule sachet with a deep red strawflower" />
        <p>{intro}</p>
      </div>
    </section>
    <section className="sec wrap split">
      <div><h2>Choose your size</h2><p>No two are quite the same, because every flower is real.</p><Folds /></div>
      <Buy />
    </section>
    <More />
  </>
);

const VIEWS = [
  { id: "1", label: "Product page 1", el: <Hanging /> },
  { id: "2", label: "Product page 2", el: <Beside /> },
  { id: "3", label: "Product page 3", el: <Story /> },
  { id: "reviews", label: "Reviews", el: <ReviewsPreview /> },
];

export default function Preview() {
  const [params, set] = useSearchParams();
  const view = VIEWS.find((v) => v.id === params.get("v")) ?? VIEWS[0];
  return (
    <div className="page">
      <div className="wrap pv-bar filters" role="group" aria-label="Choose a design">
        {VIEWS.map((v) => <button key={v.id} aria-pressed={v === view} onClick={() => set({ v: v.id }, { replace: true })}>{v.label}</button>)}
      </div>
      {view.el}
    </div>
  );
}
