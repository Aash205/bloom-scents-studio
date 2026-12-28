import { useState } from "react";
import { type Product } from "../catalogue";
import { SACHET_SIZES } from "../config";
import { Photo, priceOf, Quick } from "../parts";
import { rupees, useBag } from "../bag";

/* ---------- Product cards ---------- */

function LabCard({ p, look }: { p: Product; look: string }) {
  const bag = useBag();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<string>(SACHET_SIZES[0].id);
  const loose = p.price === undefined;
  const s = SACHET_SIZES.find((x) => x.id === size)!;
  const add = () => bag.add(loose ? { key: `${p.key}-${size}`, name: p.name, detail: s.label, price: s.price, img: p.img } : { key: p.key, name: p.name, detail: p.scent, price: p.price!, img: p.img });
  const name = <span className="lc-name">{p.name}</span>;
  const scent = <span className="lc-scent">{p.scent}</span>;
  const price = <span className="lc-price">{priceOf(p)}</span>;
  return (
    <li className={`lc look-${look}`}>
      <button className="lc-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <span className="lc-pic"><Photo name={p.img} plate={p.group} alt="" sizes="(min-width: 900px) 25vw, 47vw" /></span>
        {look === "scent" ? <>{scent}<span className="lc-line">{name}{price}</span></>
          : look === "tag" ? <span className="lc-tag">{name}{scent}{price}</span>
          : look === "buy" ? <><span className="lc-line">{name}{!loose && price}</span>{scent}</>
          : look === "wide" ? <span className="lc-text">{name}{scent}{p.lasts && <span className="lc-scent">Lasts {p.lasts.replace("-", " to ")}</span>}{price}</span>
          : <>{name}{scent}{price}</>}
      </button>
      {look === "buy" && (
        <div className="lc-buy">
          {loose && <div role="group" aria-label={`Size of ${p.name}`}>{SACHET_SIZES.slice(0, 2).map((x) => <button key={x.id} aria-pressed={size === x.id} onClick={() => setSize(x.id)}>{x.label} {rupees(x.price)}</button>)}</div>}
          <button className="btn wide" onClick={add} aria-label={`Add ${p.name} to bag`}>Add to bag</button>
        </div>
      )}
      {open && <Quick p={p} close={() => setOpen(false)} />}
    </li>
  );
}
export const Row = ({ list, look }: { list: Product[]; look: string }) => <ul className={`lab-row row-${look}`}>{list.map((p) => <LabCard key={p.key} p={p} look={look} />)}</ul>;
