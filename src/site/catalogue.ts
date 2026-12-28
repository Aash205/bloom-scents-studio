import sachetData from "@/data/waxSachets.json";
import festiveData from "@/data/festiveCandles.json";
import jarData from "@/data/jarCandles.json";
import mouldData from "@/data/mouldCandles.json";

const files = import.meta.glob(["./full/*.webp", "./img/*.webp"], { eager: true, import: "default" }) as Record<string, string>;

export const photo = (name: string, wide?: [number, number]) => {
  if (wide) return { src: files[`./full/${name}-${wide[0]}.webp`], srcSet: wide.map((w) => `${files[`./full/${name}-${w}.webp`]} ${w}w`).join(", ") };
  const full = files[`./full/${name}-360.webp`];
  if (full) return { src: full, srcSet: `${full} 360w, ${files[`./full/${name}-760.webp`]} 760w`, width: 760, height: 760 };
  return { src: files[`./img/${name}-480.webp`], srcSet: `${files[`./img/${name}-480.webp`]} 480w, ${files[`./img/${name}-900.webp`]} 900w`, width: 900, height: 720 };
};

type Raw = {
  id: number; name: string; price: number; originalPrice?: number | null; image: string;
  fragrance: string; duration?: string; category?: string; categories?: string[];
};

export type Product = {
  key: string;
  name: string;
  scent: string;
  img: string;
  group: string;
  /** Other categories it belongs in as well. */
  also?: string[];
  lasts?: string;
  /** Sachets are priced by size in config.ts, so they carry no price here. */
  price?: number;
  was?: number;
  /** A candle with no price in the list yet: people ask on WhatsApp. Give it a `price` to sell it straight away. */
  ask?: boolean;
};

const NAMES: Record<string, string> = {
  "Pheony Flower": "Peony", "octagone Jar": "Octagon Jar", "Circle TeaLight Set (pack of 4)": "Round Tealights, set of 4", "Square TeaLight Set (pack of 4)": "Square Tealights, set of 4", "LOVE - Letters": "Love Letters",
  "Sachets Bhai Bhabhi": "Bhai Bhabhi Pair", "Happy Diwali Secret Msg (Shot Glass)": "Happy Diwali Message",
};

const imageKey = (path: string) => {
  const [dir, file] = path.replace(/^\/+/, "").split("/");
  return `${dir}-${file.replace(/\.\w+$/, "").toLowerCase()}`;
};

/** Set by looking at each photo. A product can sit in two or three categories. */
const ALSO: Record<string, string[]> = {
  jars: ["diwali-mandala", "diwali-happy_diwali_secret_msg", "christmas-christmas_jars", "christmas-red_christmas", "christmas-deer_christmas", "christmas-green_christmas_jar", "christmas-tin_jar_christmas", "val-heart_jar", "val-lavender_luxury_jar", "val-mini_frost_jars", "val-pink_votive", "hp-hogwarts_jar", "hp-hp_house_color", "hp-hp_house_jar", "hp-hp_spell_jar"],
  shaped: ["diwali-ladoo_candles", "diwali-kaju_katli", "christmas-angel", "christmas-santa", "christmas-christmas_tree", "val-garden_rose", "val-red_blush", "val-love_letters", "val-mini_hearts", "val-red_hearts", "val-single_rose", "val-rose_with_bouquet", "val-wax_melts", "val-bouquet", "rakshabandhan-bro_letters", "rakshabandhan-sis_letters"],
  valentine: ["mould-rose", "mould-pheony", "jar-rose_glass_jar", "jar-pinkfloral"],
};
const alsoIn = (img: string, group: string) => Object.keys(ALSO).filter((g) => g !== group && ALSO[g].includes(img));
export const inGroup = (p: Product, g: string) => p.group === g || !!p.also?.includes(g);

/** Better pictures of the same candle, made by scripts/candle-photos.py. */
const BETTER: Record<string, string> = {
  "jar-floral_themed_jar": "c-floral", "jar-octagone_jar": "c-octagon", "jar-spice_jar": "c-spice", "jar-tea_matcha": "c-matcha", "jar-rose_glass_jar": "c-roseglass",
  "jar-amber_jar": "c-amber", "jar-ocean_themed_jar": "c-ocean", "mould-premium_pillar2": "c-premium", "diwali-happy_diwali_secret_msg": "c-secret",
};

/** The scent we suggest for each candle, matched to its photo. People can swap it for any other when they order.
    Candles not listed here keep the scent from the price list. */
const SCENT_FOR: Record<string, string[]> = {
  "Rose": ["c-roseglass", "c-floral", "jar-lotus_jar", "jar-pinkfloral", "jar-wine_jar", "mould-rose", "mould-botanical", "val-garden_rose", "val-red_blush", "val-red_hearts", "val-heart_jar", "val-love_letters", "val-pink_votive", "val-heart_tealights", "val-single_rose", "val-rose_with_bouquet", "val-bouquet", "val-wax_melts", "val-uni_urli", "n-heartcone", "n-roses"],
  "Lavender": ["jar-pixiedust_jar", "jar-holographic_jar", "jar-wooden_jar", "n-boat", "val-lavender_luxury_jar", "mould-pastel_pillar", "n-tapers"],
  "Aqua cool": ["c-ocean", "jar-votive_jar", "c-premium", "n-giftbox"],
  "Fresh": ["jar-forest_themed_jar", "mould-spiral_pillar", "mould-botanical2", "n-ribbed", "christmas-christmas_tree"],
  "Green tea matcha": ["c-matcha"],
  "Vanilla": ["c-amber", "n-coconut", "mould-pheony", "mould-wool", "n-bubble", "n-stars", "hp-hp_spell_jar"],
  "Cinnamon": ["c-spice", "jar-mason_jar", "christmas-santa", "christmas-angel", "christmas-circle_tealights", "christmas-square_tealights", "christmas-christmas_wax_sachets"],
  "Sandalwood": ["hp-hogwarts_jar"],
  "Lemon blossom": ["jar-diffuser"],
  "Cinnamon and vanilla": ["c-octagon"],
  "Rose, vanilla and lavender": ["val-mini_frost_jars", "val-mini_hearts"],
  "Aqua cool, lavender and fresh": ["n-trio"],
  "Aqua cool, fresh, lemon and rose": ["hp-hp_house_color", "hp-hp_house_jar"],
};
const scentFor = (img: string) => Object.keys(SCENT_FOR).find((s) => SCENT_FOR[s].includes(img));

const toProduct = (p: Raw, group: string, priced: boolean): Product => ({
  key: `${group}-${p.id}`,
  name: NAMES[p.name] ?? p.name,
  scent: scentFor(BETTER[imageKey(p.image)] ?? imageKey(p.image)) ?? p.fragrance,
  img: BETTER[imageKey(p.image)] ?? imageKey(p.image),
  group,
  also: alsoIn(imageKey(p.image), group),
  lasts: p.duration,
  ...(priced && { price: p.price, was: p.originalPrice ?? undefined }),
});

const festive = festiveData as unknown as Record<string, Raw[]>;
const isSachet = (p: Raw) => /sachet/i.test(p.name);

/** Designs from our own photos that were not in the old price list. */
const own = (id: string, name: string, group: string): Product => ({ key: `own-${id}`, name, scent: "Scent of your choice", img: `own-${id}`, group });

/** Shelf order, chosen by looking at the photos side by side: light linen first, then dark wood, then sea,
    then gifts. `first` is how many sit above "Make your own". */
export const SHELF = {
  first: 8,
  order: ["own-sprig", "sachets-yellow_floral", "sachets-floralred", "sachets-red1", "sachets-red2", "own-spice", "own-strawflower", "own-blush", "own-bunny", "sachets-beach_shell", "own-shells", "sachets-ocean", "own-satin", "own-rose", "rakshabandhan-sachetsbb", "christmas-christmas_wax_sachets", "own-cards", "sachets-boy_baby", "sachets-girl_baby"],
};
const place = (p: Product) => (SHELF.order.indexOf(p.img) + 1 || 99);

export const SACHETS: Product[] = [
  ...(sachetData as unknown as Raw[]).map((p) => toProduct(p, p.category ?? "family", false)),
  ...festive.rakshabandhan.filter((p) => isSachet(p) && !/bhai bhabhi/i.test(p.name)).map((p) => toProduct(p, "family", false)),
  ...festive.christmas.filter(isSachet).map((p) => toProduct(p, "festive", false)),
  own("strawflower", "Red Strawflower", "floral"),
  own("blush", "Pink Baby's Breath", "floral"),
  own("bunny", "Bunny Tail", "floral"),
  own("spice", "Star Anise and Cardamom", "floral"),
  own("sprig", "Wine Red Sprig", "floral"),
  own("rose", "Rose and Fern Pair", "floral"),
  own("shells", "Shells and Pearls Pair", "sea"),
  own("satin", "Blue Shore", "sea"),
  own("cards", "Card Night", "family"),
].sort((a, b) => place(a) - place(b));

export const SACHET_FILTERS = [
  { id: "all", label: "All" },
  { id: "floral", label: "Flowers and spice" },
  { id: "sea", label: "Seaside" },
  { id: "family", label: "For family" },
  { id: "baby", label: "Baby showers" },
  { id: "festive", label: "Christmas" },
];

/** Candles from our photos that were not in the price list. PLACEHOLDER price for all of them: replace with the real ones.
    To set one on its own, add it at the end of its line: { ...ask("n-boat", "Wooden Boat Bowl", "jars"), price: 650 }. */
const PRICE_FOR_NOW = 500;
const ask = (img: string, name: string, group: string, also?: string[]): Product => ({ key: `ask-${img}`, name, scent: scentFor(img) ?? "Scent of your choice", img, group, also, price: PRICE_FOR_NOW });

/** Shelf order for each candle category. Each line is one row on a computer: photos that share a colour or a mood. */
const CANDLE_ORDER: Record<string, string[]> = {
  jars: [
    "c-spice", "c-amber", "jar-mason_jar", "c-floral",
    "c-matcha", "jar-forest_themed_jar", "c-ocean", "jar-votive_jar",
    "c-roseglass", "jar-pinkfloral", "jar-holographic_jar", "jar-pixiedust_jar",
    "jar-lotus_jar", "jar-wooden_jar", "n-coconut", "n-boat",
    "val-heart_jar", "val-pink_votive", "val-mini_frost_jars", "val-lavender_luxury_jar",
    "c-octagon", "n-trio", "jar-wine_jar", "jar-diffuser",
    "c-secret", "diwali-mandala", "christmas-tin_jar_christmas", "christmas-christmas_jars",
    "christmas-red_christmas", "christmas-deer_christmas", "christmas-green_christmas_jar", "hp-hogwarts_jar",
    "hp-hp_house_color", "hp-hp_house_jar", "hp-hp_spell_jar",
  ],
  shaped: [
    "mould-rose", "mould-pheony", "mould-botanical", "mould-botanical2",
    "n-bubble", "n-ribbed", "c-premium", "n-giftbox",
    "mould-pastel_pillar", "n-tapers", "mould-spiral_pillar", "mould-wool",
    "val-garden_rose", "val-red_blush", "val-red_hearts", "val-single_rose",
    "n-heartcone", "val-rose_with_bouquet", "n-roses", "val-wax_melts",
    "val-love_letters", "val-mini_hearts", "rakshabandhan-sis_letters", "rakshabandhan-bro_letters",
    "diwali-ladoo_candles", "diwali-kaju_katli", "val-bouquet", "christmas-christmas_tree",
    "christmas-santa", "christmas-angel",
  ],
  valentine: [
    "val-garden_rose", "val-love_letters", "val-heart_jar", "n-heartcone",
    "val-red_blush", "val-red_hearts", "mould-rose", "c-roseglass",
    "val-pink_votive", "jar-pinkfloral", "val-mini_frost_jars", "val-lavender_luxury_jar",
    "val-single_rose", "val-rose_with_bouquet", "n-roses", "val-wax_melts",
    "val-uni_urli", "val-heart_tealights", "val-mini_hearts", "val-bouquet", "mould-pheony",
  ],
  rakhi: ["rakshabandhan-sis_letters", "rakshabandhan-bro_letters", "rakshabandhan-sis", "rakshabandhan-sachetsbb", "rakshabandhan-bhai", "rakshabandhan-bhabhi", "rakshabandhan-bro"],
  // Red silk and dark wood take turns, which also works two by two on a phone.
  diwali: [
    "diwali-circle_urli", "diwali-brass_bloom_urli", "diwali-flower_urli1", "diwali-ladoo_candles",
    "diwali-flower_urli", "n-stars", "diwali-hamper1", "diwali-kaju_katli",
    "diwali-hamper2", "diwali-mandala", "c-secret",
  ],
  christmas: [
    "christmas-christmas_tree", "christmas-red_christmas", "christmas-santa", "christmas-deer_christmas",
    "christmas-angel", "christmas-green_christmas_jar", "christmas-christmas_jars", "christmas-tin_jar_christmas",
    "christmas-circle_tealights", "christmas-square_tealights", "christmas-christmas_wax_sachets",
  ],
  wizard: ["hp-hogwarts_jar", "hp-hp_house_color", "hp-hp_house_jar", "hp-hp_spell_jar"],
};

export const CANDLES: Product[] = [
  ...festive.diwali.map((p) => toProduct(p, "diwali", true)),
  ...(jarData as unknown as Raw[]).map((p) => toProduct(p, "jars", true)),
  ...(mouldData as unknown as Raw[]).map((p) => toProduct(p, "shaped", true)),
  // Price from our Christmas flyer.
  { key: "christmas-tree", name: "Christmas Tree", scent: "Fresh", img: "christmas-christmas_tree", group: "christmas", also: ["shaped"], price: 200 },
  ...festive.christmas.filter((p) => !isSachet(p)).map((p) => toProduct(p, "christmas", true)),
  ...festive.valentine.map((p) => toProduct(p, "valentine", true)),
  ...festive.rakshabandhan.filter((p) => !isSachet(p)).map((p) => toProduct(p, "rakhi", true)),
  ...festive.harrypotter.map((p) => toProduct(p, "wizard", true)),
  ask("n-trio", "Flower and Sea Trio", "jars"),
  ask("n-coconut", "Coconut Shell", "jars"),
  ask("n-boat", "Wooden Boat Bowl", "jars"),
  ask("n-bubble", "Bubble Cube", "shaped"),
  ask("n-tapers", "Coloured Taper Set", "shaped"),
  ask("n-ribbed", "Green Ribbed Pillar", "shaped"),
  ask("n-giftbox", "Blue Gift Box", "shaped"),
  ask("n-heartcone", "Heart in a Paper Cone", "valentine", ["shaped"]),
  ask("n-roses", "Box of Three Roses", "valentine", ["shaped"]),
  ask("val-wax_melts", "Box of Rose Melts", "valentine", ["shaped"]),
  ask("val-uni_urli", "U & I Urli", "valentine"),
  ask("val-bouquet", "Wax Flower Bouquet", "valentine", ["shaped"]),
  ask("val-single_rose", "Single Rose", "valentine", ["shaped"]),
  ask("val-rose_with_bouquet", "Rose in a Paper Cone", "valentine", ["shaped"]),
  ask("n-stars", "Star Tealights", "diwali"),
];

export const CANDLE_FILTERS = [
  { id: "all", label: "All" },
  { id: "jars", label: "Jars" },
  { id: "shaped", label: "Moulded" },
  { id: "valentine", label: "Valentine’s" },
  { id: "rakhi", label: "Raksha Bandhan" },
  { id: "diwali", label: "Diwali" },
  { id: "christmas", label: "Christmas" },
  { id: "wizard", label: "Harry Potter" },
];

/** Festival pages show matching fresheners next to the candles. */
const FRESHENERS: Record<string, string> = { christmas: "festive", rakhi: "family" };
export const candlesIn = (f: string): Product[] => {
  const at = (p: Product) => (CANDLE_ORDER[f] ?? []).indexOf(p.img) + 1 || 99;
  return [...CANDLES.filter((p) => inGroup(p, f)), ...SACHETS.filter((p) => p.group === FRESHENERS[f] && (f !== "rakhi" || p.img.startsWith("rakshabandhan")))].sort((a, b) => at(a) - at(b));
};
