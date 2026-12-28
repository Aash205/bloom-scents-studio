import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Scene } from "./parts";
import { FLOWERS, flowerUrl } from "./flowers";
import { cleanWord, encode, piece, WAXES, type Design, type Piece } from "./design";
import type { MakerScene } from "./three/scenes";

/** Flower sets that leave room for a name under the hole. */
const SETS: { name: string; pic: string; make: () => Piece[] }[] = [
  { name: "Rose and fern", pic: "pressed-rose", make: () => [piece("flower", "fern", 0.060, -0.060, 0.620, -0.350), piece("flower", "pressed-rose", -0.040, -0.580, 0.500)] },
  { name: "Red strawflower", pic: "strawflower-red", make: () => [piece("flower", "statice-green", -0.040, -0.020, 0.560), piece("flower", "strawflower-red", 0, -0.560, 0.580)] },
  { name: "Yellow bloom", pic: "bloom-yellow", make: () => [piece("flower", "lavender", 0.140, 0.040, 0.340), piece("flower", "bloom-yellow", -0.020, -0.480, 0.580)] },
  { name: "Seashells", pic: "scallop", make: () => [piece("flower", "conch", 0.180, -0.050, 0.220), piece("flower", "cockle-peach", -0.180, -0.260, 0.260), piece("flower", "scallop", 0.060, -0.620, 0.340)] },
];
const letters = (w: string) => piece("word", w, 0, 0.400, Math.min(0.210, 0.860 / w.length));

/** A small working version of the designer: real 3D wax you can turn and rearrange. */
export default function Studio() {
  const [word, setWord] = useState("SIS");
  const [set, setSet] = useState(0);
  const [design, setDesign] = useState<Design>(() => ({ shape: "capsule", wax: WAXES[0].hex, pieces: [...SETS[0].make(), letters("SIS")] }));
  const [sel, setSel] = useState<number | null>(null);
  const scene = useRef<MakerScene | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const now = useRef({ design, sel });
  useEffect(() => {
    now.current = { design, sel };
    scene.current?.set(design, sel);
  }, [design, sel]);

  const write = (v: string) => {
    const raw = v.toUpperCase().slice(0, 8);
    setWord(raw);
    const w = cleanWord(raw);
    setSel(null);
    setDesign((d) => ({ ...d, pieces: [...d.pieces.filter((p) => p.kind !== "word"), ...(w ? [letters(w)] : [])] }));
  };
  const flowers = (n: number) => {
    setSet(n);
    setSel(null);
    setDesign((d) => ({ ...d, pieces: [...SETS[n].make(), ...d.pieces.filter((p) => p.kind === "word")] }));
  };

  return (
    <section className="sec wrap split studio" aria-labelledby="studio-h">
      <div>
        <div className="studio-view">
        <Scene
          className="fill"
          label={`Your freshener with ${SETS[set].name.toLowerCase()}${cleanWord(word) ? ` and the name ${cleanWord(word)}` : ""}`}
          mount={async (el) => {
            const { mountMaker } = await import("./three/scenes");
            const m = mountMaker(el, { box: frame.current!, onSelect: setSel, onGrab: () => {}, onMove: (id, x, y) => setDesign((d) => ({ ...d, pieces: d.pieces.map((p) => (p.id === id ? { ...p, x, y } : p)) })) });
            m.set(now.current.design, now.current.sel);
            scene.current = m;
            return () => {
              scene.current = null;
              m.destroy();
            };
          }}
        >
          <img className="studio-still" src={flowerUrl(SETS[set].pic)} alt="" />
        </Scene>
        <div className="frame" ref={frame} hidden />
        </div>
        <p className="studio-hint">Drag a flower to move it. Drag the wax to turn it.</p>
      </div>
      <div>
        <h2 id="studio-h">Make your own, with their name on it</h2>
        <label className="studio-name">Whose name?<input value={word} maxLength={8} placeholder="Up to 8 letters" autoComplete="off" spellCheck={false} onChange={(e) => write(e.target.value)} /></label>
        <fieldset>
          <legend>Flowers</legend>
          <div className="studio-sets">
            {SETS.map((s, n) => <button key={s.name} aria-pressed={n === set} onClick={() => flowers(n)}><img src={flowerUrl(s.pic)} alt="" width="64" height="64" loading="lazy" /><span>{s.name}</span></button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Wax</legend>
          <div className="waxes">{WAXES.map((w) => <label key={w.hex} style={{ background: w.hex }}><input type="radio" name="studio-wax" checked={design.wax === w.hex} aria-label={w.name} onChange={() => setDesign((d) => ({ ...d, wax: w.hex }))} /></label>)}</div>
        </fieldset>
        <Link className="btn" to={`/make?d=${encode(design)}`}>Finish this design</Link>
        <p className="fine">{FLOWERS.length} flowers, spices and shells to choose from in the full designer.</p>
      </div>
    </section>
  );
}
