import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent as RPointer } from "react";
import { useSearchParams } from "react-router-dom";
import { SACHET_SIZES, SCENTS } from "./config";
import { FLOWERS, flowerUrl, TRAYS, type Tray } from "./flowers";
import { rupees, useBag } from "./bag";
import { Scene } from "./parts";
import { still } from "./look";
import Mini from "./Mini";
import { BACKS, cleanWord, decode, describe, encode, freeSpot, inside, LOOKS, MAX_PIECES, piece, pieceName, pullIn, SHAPES, SIZE, WAXES, type BackId, type Design, type Look, type Piece } from "./design";
import type { MakerScene } from "./three/scenes";
import GRAIN from "./full/wall-grain.webp";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const PIECES = LOOKS.map((l) => l.make());

/** Wax that would get lost against its wall, and the wall to use instead. */
const CLASH: Record<string, [BackId, BackId]> = { "Deep red": ["wine", "honey"], Coral: ["honey", "wine"], Coffee: ["cocoa", "honey"], Matcha: ["leaf", "wine"], Butter: ["honey", "wine"], "Dusty blue": ["sea", "wine"] };

const STEPS = [
  { id: "idea", name: "Idea" },
  { id: "wax", name: "Wax" },
  { id: "place", name: "Decorate" },
  { id: "scent", name: "Scent" },
] as const;
type Step = (typeof STEPS)[number]["id"];

type Tool = { label: string; d: string; run: () => void; off?: boolean };

export default function Maker() {
  const bag = useBag();
  const [params] = useSearchParams();
  const [shared] = useState(() => decode(params.get("d") ?? ""));
  const [design, setDesign] = useState<Design>(() => shared ?? { shape: LOOKS[0].shape, wax: LOOKS[0].wax, pieces: LOOKS[0].make() });
  const [past, setPast] = useState<Design[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [step, setStep] = useState<Step>(shared ? "place" : "idea");
  const [word, setWord] = useState("");
  const [open, setOpen] = useState<Tray>("flowers");
  const [scent, setScent] = useState(LOOKS[0].scent);
  const [size, setSize] = useState<string>("big");
  const [back, setBack] = useState<BackId>(shared ? "wine" : LOOKS[0].back);
  const [said, setSaid] = useState("");
  const [ghost, setGhost] = useState<{ src?: string; x: number; y: number } | null>(null);

  const scene = useRef<MakerScene | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const now = useRef({ design, sel });
  useEffect(() => {
    now.current = { design, sel };
    scene.current?.set(design, sel);
  }, [design, sel]);

  /** Remembers the current design so the next change can be undone. */
  const mark = useCallback(() => {
    const d = now.current.design;
    setPast((p) => [...p.slice(-39), d]);
  }, []);
  const patch = useCallback((id: number, part: Partial<Piece>) => setDesign((d) => ({ ...d, pieces: d.pieces.map((p) => (p.id === id ? { ...p, ...part } : p)) })), []);

  /** Nudges a piece back so no part of it hangs off the wax. */
  const keep = (p: Piece, shape = now.current.design.shape) => scene.current?.settle(shape, p) ?? p;

  const full = design.pieces.length >= MAX_PIECES;
  const add = (kind: Piece["kind"], ref: string, at?: { x: number; y: number }) => {
    const d = now.current.design;
    if (d.pieces.length >= MAX_PIECES) return setSaid(`That's the most a freshener can hold: ${MAX_PIECES} pieces.`);
    const s = kind === "word" ? Math.min(0.17, 0.86 / ref.length) : kind === "pearl" ? 0.13 : FLOWERS.find((f) => f.id === ref)!.s;
    const spot = at ?? (kind === "word" ? pullIn(d.shape, 0, 0.42) : freeSpot(d, s));
    const p = keep(piece(kind, ref, spot.x, spot.y, s, ref === "cinnamon" ? 0.5 : 0));
    mark();
    setDesign((v) => ({ ...v, pieces: [...v.pieces, p] }));
    setSel(p.id);
    setSaid(`${pieceName(p)} added. Drag it where you like.`);
  };

  /** A tapped piece flies from the tray to the wax before it lands. */
  const send = (kind: Piece["kind"], ref: string, src: string | undefined, from: DOMRect) => {
    const d = now.current.design;
    const s = FLOWERS.find((f) => f.id === ref)?.s ?? 0.13;
    const spot = freeSpot(d, s);
    const to = scene.current?.at(spot.x, spot.y);
    if (!to || !src || still() || d.pieces.length >= MAX_PIECES) return add(kind, ref, spot);
    const img = Object.assign(new Image(), { src, className: "flying", alt: "" });
    document.body.append(img);
    const x = from.left + from.width / 2, y = from.top + from.height / 2;
    img.animate([{ transform: `translate(${x}px, ${y}px) translate(-50%, -50%)` }, { transform: `translate(${(x + to.x) / 2}px, ${Math.min(y, to.y) - 60}px) translate(-50%, -50%) rotate(-14deg) scale(1.5)`, offset: 0.55 }, { transform: `translate(${to.x}px, ${to.y}px) translate(-50%, -50%) scale(1.25)`, opacity: 0.85 }], { duration: 440, easing: "cubic-bezier(.4, 0, .3, 1)" }).finished.finally(() => {
      img.remove();
      add(kind, ref, spot);
    });
  };

  /* Dragging a piece from the tray onto the wax */
  const lift = useRef<{ kind: Piece["kind"]; ref: string; x: number; y: number; on: boolean } | null>(null);
  const skipClick = useRef(false);
  const tray = (kind: Piece["kind"], ref: string, src?: string) => ({
    onPointerDown: (e: RPointer<HTMLButtonElement>) => {
      if (!e.isPrimary || e.button) return;
      skipClick.current = false;
      lift.current = { kind, ref, x: e.clientX, y: e.clientY, on: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: RPointer) => {
      const l = lift.current;
      if (!l) return;
      if (!l.on && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 8) return;
      l.on = true;
      setGhost({ src, x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: RPointer) => {
      const l = lift.current;
      lift.current = null;
      setGhost(null);
      if (!l?.on) return;
      skipClick.current = true;
      const at = scene.current?.drop(e.clientX, e.clientY);
      if (at) add(kind, ref, at);
      else setSaid("Drop it on the wax to place it.");
    },
    onPointerCancel: () => {
      lift.current = null;
      setGhost(null);
    },
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      if (skipClick.current) return void (skipClick.current = false);
      send(kind, ref, src, e.currentTarget.getBoundingClientRect());
    },
  });

  /* The round handle on the frame: pull to resize, circle to turn */
  const twist = useRef<{ cx: number; cy: number; d: number; a: number; s: number; r: number; id: number } | null>(null);
  const cur = design.pieces.find((p) => p.id === sel);
  const handle = {
    onPointerDown: (e: RPointer<HTMLElement>) => {
      if (!cur || !box.current) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const b = box.current.getBoundingClientRect();
      const cx = b.left + b.width / 2;
      const cy = b.top + b.height / 2;
      mark();
      twist.current = { cx, cy, d: Math.hypot(e.clientX - cx, e.clientY - cy), a: Math.atan2(e.clientY - cy, e.clientX - cx), s: cur.s, r: cur.r, id: cur.id };
    },
    onPointerMove: (e: RPointer) => {
      const t = twist.current;
      if (!t) return;
      const d = Math.hypot(e.clientX - t.cx, e.clientY - t.cy);
      const p = now.current.design.pieces.find((q) => q.id === t.id);
      if (p) patch(t.id, keep({ ...p, s: clamp((t.s * d) / t.d, SIZE.min, SIZE.max), r: t.r - (Math.atan2(e.clientY - t.cy, e.clientX - t.cx) - t.a) }));
    },
    onPointerUp: () => (twist.current = null),
    onPointerCancel: () => (twist.current = null),
  };

  const change = (part: Partial<Piece>) => {
    if (!cur) return;
    mark();
    patch(cur.id, keep({ ...cur, ...part }));
  };
  const remove = () => {
    if (!cur) return;
    mark();
    setDesign((d) => ({ ...d, pieces: d.pieces.filter((p) => p.id !== cur.id) }));
    setSel(null);
    setSaid(`${pieceName(cur)} removed`);
  };
  const reorder = (up: boolean) => {
    if (!cur) return;
    mark();
    setDesign((d) => {
      const rest = d.pieces.filter((p) => p.id !== cur.id);
      return { ...d, pieces: up ? [...rest, cur] : [cur, ...rest] };
    });
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setDesign(last);
    setPast((p) => p.slice(0, -1));
    setSel(null);
  };
  const keys = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") return e.preventDefault(), undo();
    if (!cur) return;
    const by = e.shiftKey ? 0.1 : 0.03;
    const go: Record<string, [number, number]> = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] };
    if (go[e.key]) {
      const [x, y] = [cur.x + go[e.key][0], cur.y + go[e.key][1]];
      if (inside(design.shape, x, y)) change({ x, y });
    } else if (e.key === "+" || e.key === "=") change({ s: clamp(cur.s * 1.1, SIZE.min, SIZE.max) });
    else if (e.key === "-") change({ s: clamp(cur.s / 1.1, SIZE.min, SIZE.max) });
    else if (e.key === "[") change({ r: cur.r + 0.15 });
    else if (e.key === "]") change({ r: cur.r - 0.15 });
    else if (e.key === "Delete" || e.key === "Backspace") remove();
    else if (e.key === "Escape") setSel(null);
    else return;
    e.preventDefault();
  };

  const tools: Tool[] = [
    { label: "Smaller", d: "M5 12h14", run: () => change({ s: clamp(cur!.s / 1.12, SIZE.min, SIZE.max) }) },
    { label: "Bigger", d: "M5 12h14M12 5v14", run: () => change({ s: clamp(cur!.s * 1.12, SIZE.min, SIZE.max) }) },
    { label: "Turn left", d: "M4 5v5h5M4.500 10a8 8 0 1 1-.500 4", run: () => change({ r: cur!.r + Math.PI / 12 }) },
    { label: "Turn right", d: "M20 5v5h-5M19.500 10a8 8 0 1 0 .500 4", run: () => change({ r: cur!.r - Math.PI / 12 }) },
    { label: "To front", d: "M8 8h12v12H8zM4 14V4h10", run: () => reorder(true) },
    { label: "To back", d: "M4 4h12v12H4zM20 10v10H10", run: () => reorder(false) },
    { label: "Copy", d: "M9 9h11v11H9zM15 5V4H4v11h1", run: () => add(cur!.kind, cur!.ref, pullIn(design.shape, cur!.x + 0.14, cur!.y - 0.1)), off: full },
    { label: "Remove", d: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", run: remove },
  ];

  /* Whole-freshener changes */
  const applyLook = (l: Look | null) => {
    mark();
    setSel(null);
    if (!l) return setDesign((d) => ({ ...d, pieces: [] }));
    setDesign({ shape: l.shape, wax: l.wax, pieces: l.make().map((p) => keep(p, l.shape)) });
    setScent(l.scent);
    setBack(l.back);
  };
  const surprise = () => {
    const l = pick(LOOKS);
    const shape = pick(SHAPES).id;
    const flip = Math.random() < 0.5 ? -1 : 1;
    mark();
    setSel(null);
    setDesign({ shape, wax: pick([l.wax, l.wax, ...WAXES.map((w) => w.hex)]), pieces: l.make().map((p) => keep({ ...p, ...pullIn(shape, p.x * flip + (Math.random() - 0.5) * 0.16, p.y + (Math.random() - 0.5) * 0.16), r: p.r + (Math.random() - 0.5) * 0.9 }, shape)) });
    setScent(l.scent);
    setBack(l.back);
    setSaid(`Something new, based on ${l.name}`);
  };
  const setWax = (w: (typeof WAXES)[number]) => {
    mark();
    setDesign((d) => ({ ...d, wax: w.hex }));
    scene.current?.swing(0.35);
    const c = CLASH[w.name];
    if (c?.[0] === back) setBack(c[1]);
  };

  const chosen = SACHET_SIZES.find((s) => s.id === size)!;
  const shapeName = SHAPES.find((s) => s.id === design.shape)!.name;
  const waxName = WAXES.find((w) => w.hex === design.wax)!.name;
  const wall = BACKS.find((b) => b.id === back)!;
  const at = STEPS.findIndex((s) => s.id === step);

  const addToBag = () => {
    const code = encode(design);
    bag.add({
      key: `made-${code}-${scent}-${size}`,
      name: "Your own freshener",
      detail: `${chosen.label}, ${shapeName.toLowerCase()} in ${waxName.toLowerCase()} wax, ${scent.toLowerCase()} scent, ${describe(design.pieces)}`,
      price: chosen.price,
      thumb: scene.current?.picture(144, 0.7, [wall.from, wall.to]),
      link: `${location.origin}${import.meta.env.BASE_URL}make?d=${code}`,
    });
  };
  const save = () => {
    const url = scene.current?.picture(1000, 0.92, [wall.from, wall.to]);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-sparkupp-freshener.jpg";
    a.click();
  };

  /** The pieces lying around the wall lean away from the mouse a little. */
  const lean = (e: RPointer<HTMLDivElement>) => {
    const r = stage.current!.getBoundingClientRect();
    stage.current!.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    stage.current!.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <div className="maker">
      <div className="stage" ref={stage} onPointerMove={lean} style={{ "--grain": `url(${GRAIN})` } as CSSProperties}>
        {BACKS.map((b) => <i key={b.id} className={`stage-wall${b.id === back ? " on" : ""}`} style={{ background: `radial-gradient(75% 70% at 42% 36%, ${b.from}, ${b.to})` }} />)}
        <div className="stage-bits" key={back} aria-hidden="true">{wall.bits.map((b, i) => <span key={i} className={`sb${i}`}><img src={flowerUrl(b)} alt="" draggable={false} /></span>)}</div>
        <div className="stage-view" tabIndex={0} role="group" onKeyDown={keys} aria-label={`Your freshener: ${shapeName} in ${waxName} wax with ${describe(design.pieces)}. Choose a piece under Decorate, then use the arrow keys to move it, plus and minus to resize, and square brackets to turn.`}>
          <Scene
            className="fill"
            mount={async (el) => {
              const { mountMaker } = await import("./three/scenes");
              const m = mountMaker(el, { box: box.current!, onSelect: setSel, onGrab: mark, onMove: (id, x, y) => patch(id, { x, y }) });
              m.set(now.current.design, now.current.sel);
              scene.current = m;
              return () => {
                scene.current = null;
                m.destroy();
              };
            }}
          >
            <p className="no3d">The preview needs WebGL, which is switched off in this browser. You can still <a href="./sachets">shop our fresheners</a>.</p>
          </Scene>
          <div className="frame" ref={box} hidden><span {...handle} /></div>
        </div>
        <div className="stage-top">
          <button className="chip" onClick={undo} disabled={!past.length}>Undo</button>
          <button className="chip" onClick={save}>Save picture</button>
        </div>
        {cur ? (
          <div className="stage-foot tools" role="toolbar" aria-label={`Change ${pieceName(cur)}`}>
            {tools.map((t) => (
              <button key={t.label} onClick={t.run} disabled={t.off}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={t.d} /></svg>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="stage-foot stage-idle">
            <div className="walls" role="group" aria-label="Background">{BACKS.map((b) => <button key={b.id} aria-label={b.name} title={`${b.name} background`} aria-pressed={b.id === back} style={{ background: `linear-gradient(135deg, ${b.from}, ${b.to})` }} onClick={() => setBack(b.id)} />)}</div>
            <button className="chip" onClick={surprise}>Surprise me</button>
          </div>
        )}
      </div>

      <div className="bench">
        <ol className="steps-bar">
          {STEPS.map((s, i) => <li key={s.id}><button aria-current={s.id === step ? "step" : undefined} data-done={i < at || undefined} onClick={() => setStep(s.id)}><i>{i + 1}</i>{s.name}</button></li>)}
        </ol>

        <div className="bench-body" key={step}>
          {step === "idea" && (
            <>
              <h3>Start from an idea</h3>
              <div className="looks">
                {LOOKS.map((l, i) => {
                  const b = BACKS.find((x) => x.id === l.back)!;
                  return (
                    <button key={l.name} onClick={() => applyLook(l)}>
                      <span style={{ background: `radial-gradient(circle at 40% 30%, ${b.from}, ${b.to})` }}><Mini look={l} pieces={PIECES[i]} /></span>
                      {l.name}
                    </button>
                  );
                })}
                <button onClick={() => { applyLook(null); setStep("wax"); }}><span className="looks-blank"><Mini look={design} pieces={[]} /></span>Blank wax</button>
              </div>
            </>
          )}

          {step === "wax" && (
            <>
              <fieldset>
                <legend>Shape <small>{shapeName}</small></legend>
                <div className="shapes">
                  {SHAPES.map((s) => (
                    <label key={s.id}>
                      <input type="radio" name="shape" checked={design.shape === s.id} onChange={() => {
                        mark();
                        setDesign((d) => ({ ...d, shape: s.id, pieces: d.pieces.map((p) => keep({ ...p, ...pullIn(s.id, p.x, p.y) }, s.id)) }));
                      }} />
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.d} /></svg>
                      <span>{s.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Wax colour <small>{waxName}</small></legend>
                <div className="waxes">
                  {WAXES.map((w) => (
                    <label key={w.hex} title={w.name} style={{ background: w.swirl ? `conic-gradient(from 40deg, ${w.hex}, ${w.swirl} 22%, ${w.hex} 45%, ${w.hex} 58%, ${w.swirl} 78%, ${w.hex})` : w.hex }}>
                      <input type="radio" name="wax" checked={design.wax === w.hex} aria-label={w.name} onChange={() => setWax(w)} />
                    </label>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {step === "place" && (
            <>
              <h3>Pick and place</h3>
              <p>Tap to add, or drag it onto the wax. {design.pieces.length} of {MAX_PIECES} placed.</p>
              <div className="tabs" role="group" aria-label="Kind of piece">
                {TRAYS.map((t) => <button key={t.id} type="button" className="chip" aria-pressed={open === t.id} onClick={() => setOpen(t.id)}>{t.name}</button>)}
              </div>
              {open !== "letters" ? (
                <div className="tray" key={open}>
                  {(open === "sparkle" || open === "sea") && <button {...tray("pearl", "pearl")}><i className="pearl" /><span>Pearl</span></button>}
                  {FLOWERS.filter((f) => f.tray === open).map((f) => (
                    <button key={f.id} {...tray("flower", f.id, flowerUrl(f.id))}>
                      <img src={flowerUrl(f.id)} alt="" width="64" height="64" draggable={false} />
                      <span>{f.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <form className="word" onSubmit={(e) => {
                  e.preventDefault();
                  const w = cleanWord(word);
                  if (w) add("word", w);
                  setWord("");
                }}>
                  <label>Letter beads<input value={word} maxLength={8} placeholder="Up to 8 letters" autoComplete="off" onChange={(e) => setWord(e.target.value.toUpperCase())} /></label>
                  <button className="btn btn-line" disabled={!cleanWord(word)}>Add letters</button>
                </form>
              )}
              {design.pieces.length > 0 && (
                <div className="placed" onKeyDown={keys}>
                  <span>On the wax</span>
                  {design.pieces.map((p) => <button key={p.id} className="chip" aria-pressed={p.id === sel} onClick={() => setSel(p.id === sel ? null : p.id)}>{pieceName(p)}</button>)}
                </div>
              )}
            </>
          )}

          {step === "scent" && (
            <>
              <fieldset>
                <legend>Scent <small>{scent}</small></legend>
                <div className="scent-list">
                  {SCENTS.map((s) => (
                    <label key={s.name}>
                      <input type="radio" name="scent" checked={scent === s.name} onChange={() => setScent(s.name)} />
                      <img src={flowerUrl(s.pic)} alt="" width="40" height="40" />
                      <span>{s.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="maker-sizes">
                <legend>Size</legend>
                {SACHET_SIZES.map((s) => <label key={s.id}><input type="radio" name="maker-size" checked={size === s.id} onChange={() => setSize(s.id)} /><span>{s.label}</span><span>{rupees(s.price)}</span></label>)}
              </fieldset>
            </>
          )}
        </div>

        <div className="bench-foot">
          <p><b>{rupees(chosen.price)}</b><span>{chosen.label}, {scent.toLowerCase()}</span></p>
          {at < STEPS.length - 1 && <button className="btn btn-line" onClick={() => setStep(STEPS[at + 1].id)}>Next: {STEPS[at + 1].name.toLowerCase()}</button>}
          <button className="btn" onClick={addToBag}>Add to bag</button>
          <small>We get your exact design with the order. Dried flowers vary, so yours will be close, not identical.</small>
        </div>
      </div>

      <p className="sr" role="status">{said}</p>
      {ghost && <div className="ghost" style={{ left: ghost.x, top: ghost.y }}>{ghost.src ? <img src={ghost.src} alt="" /> : <i className="pearl" />}</div>}
    </div>
  );
}
