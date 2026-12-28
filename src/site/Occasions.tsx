import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { Photo } from "./parts";
import { still, useLook, useTilt } from "./look";

const THEMES = [
  ["diwali-brass_bloom_urli", "Diwali", "/candles?type=diwali"],
  ["christmas-christmas_tree", "Christmas", "/candles?type=christmas"],
  ["val-rose_with_bouquet", "Valentine's", "/candles?type=valentine"],
  ["rakshabandhan-sachetsbb", "Raksha Bandhan", "/candles?type=rakhi"],
  ["sachets-boy_baby", "Baby showers", "/sachets?type=baby"],
];

/** Photos dealt out like cards. They lean and lift towards the mouse. */
function Tilt() {
  const box = useRef<HTMLUListElement>(null);
  useTilt(box);
  useEffect(() => {
    const el = box.current!;
    if (still()) return;
    const cards = [...el.children] as HTMLElement[];
    const ctx = gsap.context(() => {});
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const b = el.getBoundingClientRect();
      ctx.add(() =>
        cards.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          gsap.fromTo(c, { x: b.left + b.width / 2 - r.left - r.width / 2, y: 120, rotation: (i - 2) * 7, opacity: 0, zIndex: 5 - i }, { x: 0, y: 0, rotation: 0, opacity: 1, duration: 1.25, delay: i * 0.09, ease: "power3.out", clearProps: "all" });
        }),
      );
    }, { rootMargin: "0px 0px -22% 0px" });
    gsap.set(cards, { opacity: 0 });
    io.observe(el);
    return () => {
      io.disconnect();
      ctx.revert();
      gsap.set(cards, { clearProps: "all" });
    };
  }, []);
  return (
    <ul className="themes" ref={box}>
      {THEMES.map(([img, name, to]) => (
        <li key={name}><Link to={to} data-tilt><span className="zoom sheen"><Photo name={img} alt="" sizes="(min-width: 760px) 46vw, 90vw" /></span><b>{name}</b></Link></li>
      ))}
    </ul>
  );
}

/** A hand of cards. The one under the mouse comes to the front. */
export function Fan({ list = THEMES }: { list?: string[][] }) {
  const box = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = box.current!;
    const cards = [...el.children] as HTMLElement[];
    const mid = (cards.length - 1) / 2;
    let want = mid, now = mid, open = still() ? 1 : 0, raf = 0;
    const draw = () => {
      now += (want - now) * 0.09;
      open += (1 - open) * 0.06;
      const w = cards[0].offsetWidth;
      const gap = Math.min(w * 0.74, (el.clientWidth - w * 1.18) / (cards.length - 1));
      cards.forEach((c, i) => {
        const d = i - now;
        const near = Math.max(0, 1 - Math.abs(d));
        c.style.transform = `translate(-50%, 0) translate(${((i - mid) * gap * open).toFixed(1)}px, ${(Math.abs(d) ** 1.4 * 13 - near * 14).toFixed(1)}px) rotate(${(d * 3.8 * open).toFixed(2)}deg) scale(${(0.86 + near * 0.16).toFixed(3)})`;
        c.style.zIndex = String(20 - Math.round(Math.abs(d) * 4));
        c.classList.toggle("near", near > 0.5);
      });
      raf = Math.abs(want - now) > 0.002 || open < 0.998 ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => (raf ||= requestAnimationFrame(draw));
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (io.disconnect(), wake()), { threshold: 0.3 });
    io.observe(el);
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      want = Math.max(0, Math.min(cards.length - 1, ((e.clientX - r.left) / r.width) * cards.length - 0.5));
      wake();
    };
    const focus = (e: FocusEvent) => {
      want = Math.max(0, cards.findIndex((c) => c.contains(e.target as Node)));
      wake();
    };
    const size = new ResizeObserver(wake);
    size.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("focusin", focus);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      size.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("focusin", focus);
    };
  }, []);
  return (
    <ul className="fan" ref={box}>
      {list.map(([img, name, to]) => <li key={name}><Link to={to} draggable={false}><Photo name={img} alt="" sizes="(min-width: 760px) 22rem, 60vw" /><b>{name}</b></Link></li>)}
    </ul>
  );
}

/** A list of names. The photo for each one follows the mouse. */
function Follow() {
  const box = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover)").matches) return;
    const el = box.current!;
    const go = { duration: still() ? 0 : 0.7, ease: "power3.out" };
    const x = gsap.quickTo(card.current, "x", go), y = gsap.quickTo(card.current, "y", go), r = gsap.quickTo(card.current, "rotation", go);
    let last = 0;
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      x(e.clientX - b.left);
      y(e.clientY - b.top);
      r(Math.max(-10, Math.min(10, (e.clientX - last) * 0.6)));
      last = e.clientX;
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);
  return (
    <div className="follow" ref={box} onPointerLeave={() => setAt(null)}>
      <ul>{THEMES.map(([img, name, to], i) => <li key={name} onPointerEnter={() => setAt(i)} className={at === i ? "now" : ""}><Link to={to}><Photo name={img} alt="" sizes="6rem" /><b>{name}</b></Link></li>)}</ul>
      <div className="follow-card" ref={card} aria-hidden="true"><div className={at === null ? "" : "on"}>{THEMES.map(([img], i) => <Photo key={img} name={img} alt="" sizes="22rem" plate={at === i ? "on" : undefined} />)}</div></div>
    </div>
  );
}

export default function Occasions() {
  const look = useLook("cards");
  return (
    <section className="sec wrap" aria-labelledby="themes-h">
      <h2 id="themes-h">Made for the occasion</h2>
      {look === "fan" ? <Fan /> : look === "follow" ? <Follow /> : <Tilt />}
    </section>
  );
}
