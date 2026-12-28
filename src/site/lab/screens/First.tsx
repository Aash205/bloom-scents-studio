import { Link } from "react-router-dom";
import { Fan } from "../../Occasions";
import { Photo } from "../../parts";
import { imgs } from "../data";

/* PREVIEW ONLY. Three openings led by candles. Wax fresheners stay in the menu and get their own part further down. */

const CARDS = [
  { photo: "jar-amber_jar", name: "For your home", to: "/candles" },
  { photo: "diwali-brass_bloom_urli", name: "For festivals", to: "/candles?type=diwali" },
  { photo: "gift-wedding", name: "For gifts", to: "/gifting" },
];
const HAND = imgs("mould-wool", "jar-wooden_jar", "jar-amber_jar", "jar-lotus_jar", "mould-pheony").map((p) => [p.img, p.name, "/candles"]);

const Words = () => (
  <div className="start-words">
    <h1>Light one and stay a while</h1>
    <p>Scented candles, hand-poured with love.</p>
    <Link className="btn" to="/candles">Shop candles</Link>
  </div>
);
const Card = ({ photo, name, to }: (typeof CARDS)[number]) => (
  <Link className="big-card" to={to}><span><Photo name={photo} alt="" sizes="(min-width: 760px) 40vw, 100vw" eager /></span><b>{name}</b></Link>
);

export const ThreeCards = () => <section className="start start-three"><Words /><div>{CARDS.map((c) => <Card key={c.name} {...c} />)}</div></section>;

export const PhotoAndCards = () => (
  <section className="start start-photo">
    <div className="start-main"><Words /><Photo name="jar-mason_jar" alt="Candle in an amber glass jar with cinnamon sticks" sizes="(min-width: 760px) 40vw, 100vw" eager /></div>
    <div className="start-side">{CARDS.slice(1).map((c) => <Card key={c.name} {...c} />)}</div>
  </section>
);

export const HandOfCards = () => <section className="start start-hand"><Words /><Fan list={HAND} /></section>;
