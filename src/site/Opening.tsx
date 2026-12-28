import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { homePhoto } from "./homePhotos";

/* The dark opening: a stack of three photos. The front one lifts away and drops to the back. */

const TITLE = "Poured slowly, scented softly";
const PHOTOS = [
  { img: "t-botanical", name: "Botanical candles", to: "/candles", alt: "Three botanical candles on dark wood with eucalyptus" },
  { img: "t-jar", name: "Amber jar candles", to: "/candles", alt: "Amber SparkUpp jar candle with cinnamon sticks and dried orange" },
  { img: "t-freshener", name: "Wax fresheners", to: "/sachets", alt: "Hexagon wax freshener with pressed wine-red flowers on dark wood" },
];
const COUNT = PHOTOS.length;

export default function Opening() {
  const [at, setAt] = useState(0);
  const from = useRef<number | null>(null), swiped = useRef(false);
  const go = (by: number) => setAt((v) => (v + by + COUNT) % COUNT);
  // The menu is light on wine for as long as it sits over the wine part of the page
  useEffect(() => {
    const root = document.documentElement, over = new Set<Element>();
    root.toggleAttribute("data-dim", scrollY < innerHeight / 2);
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? over.add(e.target) : over.delete(e.target)));
      root.toggleAttribute("data-dim", over.size > 0);
    }, { rootMargin: "0px 0px -95% 0px" });
    document.querySelectorAll(".opening, .days-in").forEach((e) => io.observe(e));
    return () => {
      io.disconnect();
      root.removeAttribute("data-dim");
    };
  }, []);
  return (
    <section className="opening" aria-labelledby="open-h">
      <div className="wrap opening-in">
        <div className="opening-text">
          <h1 id="open-h">{TITLE.split(" ").map((w, i) => <span key={w} style={{ "--i": i } as CSSProperties}>{w} </span>)}</h1>
          <p>Scented candles and wax fresheners with real dried flowers, hand-poured with love.</p>
          <div className="opening-do">
            <Link className="btn" to="/candles">Shop candles</Link>
            <Link className="btn btn-line" to="/sachets">Shop wax fresheners</Link>
          </div>
        </div>
        <div className="opening-art">
          <div
            className="stack"
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              from.current = e.clientX;
              swiped.current = false;
            }}
            onPointerUp={(e) => {
              const by = e.clientX - (from.current ?? e.clientX);
              from.current = null;
              if (Math.abs(by) < 40) return;
              swiped.current = true;
              go(by < 0 ? 1 : -1);
            }}
          >
            {PHOTOS.map((p, n) => {
              const place = (n - at + COUNT) % COUNT;
              return (
                <Link
                  key={p.img}
                  to={p.to}
                  className={`p${place}`}
                  tabIndex={place ? -1 : 0}
                  aria-hidden={place > 0}
                  onClick={(e) => {
                    // A swipe is not a click, and a card behind comes forward first
                    if (swiped.current || place) e.preventDefault();
                    if (!swiped.current && place) setAt(n);
                    swiped.current = false;
                  }}
                >
                  <img {...homePhoto(p.img)} sizes="(min-width: 900px) 34rem, 80vw" alt={p.alt} draggable={false} />
                </Link>
              );
            })}
          </div>
        </div>
        {/* The line under the name fills in CSS; when it is full, the next photo comes */}
        <div className="opening-pick" role="group" aria-label="Photos" onAnimationEnd={(e) => e.animationName === "fill" && go(1)}>
          {PHOTOS.map((p, n) => <button key={p.img} aria-pressed={n === at} onClick={() => setAt(n)}>{p.name}</button>)}
        </div>
      </div>
    </section>
  );
}
