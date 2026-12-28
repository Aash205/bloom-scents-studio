import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { homePhoto } from "./homePhotos";

/** Photos share one warm light, and each product fills about the same part of its frame (scripts/grade-photos.py). */
const DAYS = [
  { name: "Diwali", to: "/candles?type=diwali", img: "occ-diwali", alt: "Flower urli candle among marigolds and lamps" },
  { name: "Christmas", to: "/candles?type=christmas", img: "occ-christmas", alt: "Silver glass candle with red snowflakes, fairy lights behind" },
  { name: "Valentine’s", to: "/candles?type=valentine", img: "occ-valentine", alt: "Rose candle in a wine paper cone with a satin ribbon" },
  { name: "Raksha Bandhan", to: "/candles?type=rakhi", img: "occ-rakhi", alt: "Wax freshener with Bro in letter beads and yellow flowers" },
  { name: "Baby showers", to: "/sachets?type=baby", img: "occ-baby", alt: "Blue pram freshener with teddy tealights" },
];

/** Five equal arches that fit on one screen. On a phone they become a row to swipe. */
export default function Days() {
  const box = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    }, { rootMargin: "0px 0px -35% 0px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  return (
    <section className={`days${seen ? " in" : ""}`} ref={box} aria-labelledby="days-h">
      <div className="wrap days-in">
        <div className="days-top">
          <h2 id="days-h">Made for the occasion</h2>
          <p>Pick the day and see what we make for it.</p>
        </div>
        <ul>
          {DAYS.map((d, i) => (
            <li key={d.name} style={{ "--i": i } as CSSProperties}>
              <Link to={d.to}><span><img {...homePhoto(d.img)} sizes="(min-width: 900px) 20rem, 66vw" alt={d.alt} /></span><b>{d.name}</b></Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
