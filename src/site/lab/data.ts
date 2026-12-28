import { CANDLES, SACHETS, type Product } from "../catalogue";
import { SACHET_SIZES } from "../config";

/* PREVIEW ONLY. Everything in this folder opens at /design while developing and is left out of the published site. */

export const COLOURS = [
  { id: "brick", name: "Oat, brick and sand", from: "Baked brick and dry sand.", why: "Chosen on 26 December 2026." },
] as const;

export const LETTERS = [
  { id: "forum", name: "Forum with Mulish", why: "Used today. Roman and calm." },
  { id: "belleza", name: "Belleza with Figtree", why: "Slim, like a fashion label. The most modern." },
  { id: "bodoni", name: "Bodoni with Jost", why: "Thick and thin strokes. The perfume-shop look, close to what Kimirica does." },
  { id: "gilda", name: "Gilda with Hanken", why: "Classic and very easy to read. Nearest to Diptyque and Jo Malone." },
  { id: "rosarivo", name: "Rosarivo with Mulish", why: "Curled, romantic letters that look a little hand-set. The softest." },
] as const;

export const CARDS = [
  { id: "quiet", name: "Quiet", why: "Photo, name, scent, price. This is what you have now." },
  { id: "scent", name: "Scent first", why: "The smell is the big line and the name is small, because scent is what buyers rate as most important." },
  { id: "tag", name: "Hang tag", why: "Name and price sit on a small tag hanging from the photo, like your fresheners hang on their cords." },
  { id: "buy", name: "Quick buy", why: "Pick a size and add to the bag without opening anything. Fastest for people who already know you." },
  { id: "wide", name: "Side by side", why: "Photo on the left, details on the right. More room for words, but fewer products on screen." },
] as const;

/** Read from each live website on 26 December 2026. */
export const BRANDS: { name: string; place: string; colours: string[]; type: string; learn: string }[] = [
  { name: "Diptyque", place: "France", colours: ["#ffffff", "#f8f8f8", "#24354f", "#000000"], type: "Own classic serif, plain sans", learn: "White page. The colour comes from candlelit photos." },
  { name: "Jo Malone", place: "Britain", colours: ["#fcf9ee", "#f7f4e9", "#292929"], type: "Own serif, own sans", learn: "Cream label, cream page. The site looks like the product." },
  { name: "Byredo", place: "Sweden", colours: ["#ffffff", "#f5f5f5", "#000000"], type: "One small sans", learn: "Tiny type and a lot of quiet space." },
  { name: "Boy Smells", place: "USA", colours: ["#fff8f5", "#e8d1ff", "#030303"], type: "Two sans, one bold", learn: "One lilac makes it easy to remember. The scent family is on every card." },
  { name: "Voluspa", place: "USA", colours: ["#ffffff", "#f5f5f5", "#000000"], type: "Light sans, some serif", learn: "“Shop by scent” comes first in the menu." },
  { name: "P.F. Candle Co.", place: "USA", colours: ["#fdfbf5", "#d6cdb9", "#462c08"], type: "Narrow label type, typewriter", learn: "The letters copy the jar label. Brown glass in the main photo." },
  { name: "Kimirica", place: "India", colours: ["#ffffff", "#f9f9f9", "#000000"], type: "Wide sans, Didot", learn: "Opens on a hand lighting a jar. Gifting has its own place in the menu." },
  { name: "Ekam", place: "India", colours: ["#ffffff", "#fbf7f0", "#0f3b3a"], type: "Soft serif, plain sans", learn: "Bottle green with cream. Corporate gifting and Track order in the menu." },
  { name: "Forest Essentials", place: "India", colours: ["#ffffff", "#f0f0f0", "#e7721b"], type: "Serif, plain sans", learn: "Painted Indian gardens around the product. Free gifts by amount spent." },
  { name: "RAD LVNG", place: "India", colours: ["#fff7f0", "#eadbcf", "#6a463a"], type: "Round modern sans", learn: "Cream and cocoa, small letters, a WhatsApp button." },
];

const all = [...SACHETS, ...CANDLES];
export const byImg = (img: string) => all.find((p) => p.img === img)!;
export const cheapest = Math.min(...SACHET_SIZES.map((s) => s.price));
export const costOf = (p: Product) => p.price ?? cheapest;

export const imgs = (...n: string[]) => n.map(byImg);
export const MIX = imgs("sachets-floralred", "jar-mason_jar", "mould-pheony", "diwali-flower_urli1");
