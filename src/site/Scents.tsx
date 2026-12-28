import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { CANDLES, SACHETS, type Product } from "./catalogue";
import { flowerUrl } from "./flowers";
import { priceOf, Quick } from "./parts";

/** Sorted by the scent names in our price list. `bits` are [dried flower, left %, top %, width %, turn, depth]. */
const SCENTS: { id: string; label: string; text: string; match: RegExp; bits: [string, number, number, number, number, number][] }[] = [
  { id: "floral", label: "Floral", text: "Rose, lavender, jasmine and peony", match: /rose|lavender|jasmine|peony|blossom/i, bits: [["gypsophila", 46, 4, 13, 18, 1], ["pressed-rose", 8, 10, 15, -12, 2], ["lavender", 30, 34, 11, 30, 3]] },
  { id: "fresh", label: "Fresh", text: "Sea breeze, cotton, tea and mint", match: /sea|marine|cotton|tea|mint|mitti|lemon|aqua|fresh/i, bits: [["fern", 40, 3, 11, 24, 1], ["scallop", 8, 13, 13, -14, 3], ["cockle", 29, 37, 9, 20, 2]] },
  { id: "warm", label: "Warm", text: "Sandalwood, cinnamon and amber", match: /sandal|oudh|cinnamon|saffron|amber/i, bits: [["orange-half", 40, 8, 14, 12, 2], ["star-anise", 9, 9, 13, -8, 3], ["cinnamon", 20, 41, 19, -18, 1]] },
  { id: "sweet", label: "Sweet", text: "Vanilla, gingerbread and soft powder", match: /vanilla|ginger|powder/i, bits: [["bunny-tail", 41, 3, 12, 20, 1], ["strawflower-pink", 8, 11, 15, 0, 3], ["cardamom", 31, 40, 10, -20, 2]] },
];

/** Two fresheners and two candles, with different scents where we have them. */
function matches(re: RegExp) {
  const pick = (list: Product[], n: number) => {
    const all = list.filter((p) => re.test(p.scent));
    const varied = all.filter((p, i) => all.findIndex((q) => q.scent === p.scent) === i);
    return [...varied, ...all.filter((p) => !varied.includes(p))].slice(0, n);
  };
  const a = pick(SACHETS, 2);
  return [...a, ...pick(CANDLES.filter((p) => p.group === "jars" || p.group === "shaped" || p.group === "valentine"), 4 - a.length)];
}

/** Four scents, told with the dried flowers and spices we use. The open one lists what to buy. */
export default function Scents() {
  const [open, setOpen] = useState(0);
  const [quick, setQuick] = useState<Product | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    box.current!.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    box.current!.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  return (
    <section className="sec wrap" aria-labelledby="scents-h">
      <h2 id="scents-h">Start with a scent</h2>
      <div className="scents" ref={box} onPointerMove={move}>
        {SCENTS.map((s, n) => (
          <div key={s.id} className={`scent${n === open ? " open" : ""}`} data-scent={s.id} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(n)}>
            <div className="scent-bits" aria-hidden="true">
              {s.bits.map(([id, x, y, w, r, d]) => <img key={id} src={flowerUrl(id)} alt="" loading="lazy" style={{ "--x": x, "--y": y, "--w": w, "--r": `${r}deg`, "--d": d } as CSSProperties} />)}
            </div>
            <h3><button aria-expanded={n === open} aria-controls={`scent-${s.id}`} onClick={() => setOpen(n)}>{s.label}</button></h3>
            <div className="scent-more" id={`scent-${s.id}`}>
              <p>{s.text}</p>
              <ul>{matches(s.match).map((p) => <li key={p.key}><button tabIndex={n === open ? 0 : -1} onClick={() => setQuick(p)} aria-haspopup="dialog"><span>{p.name}</span><span>{priceOf(p)}</span></button></li>)}</ul>
            </div>
          </div>
        ))}
      </div>
      {quick && <Quick p={quick} close={() => setQuick(null)} />}
    </section>
  );
}
