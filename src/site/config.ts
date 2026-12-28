/* ------------------------------------------------------------------
   EDIT THIS FILE to change prices, contact details and settings.
   ------------------------------------------------------------------ */

/** Sachet prices in rupees. PLACEHOLDERS: replace with the real price list. */
export const SACHET_SIZES = [
  { id: "small", label: "Small", price: 199, pieces: 1 },
  { id: "big", label: "Big", price: 300, pieces: 1 },
  { id: "combo2", label: "Combo of 2", price: 549, pieces: 2 },
  { id: "combo3", label: "Combo of 3", price: 799, pieces: 3 },
] as const;

/** Scents people can choose for candles and in the freshener maker, with the picture shown beside each.
    All are named somewhere in our own catalogue. Delete any you don't pour, add any you do. */
export const SCENTS: { name: string; pic: string }[] = [
  { name: "Rose", pic: "pressed-rose" },
  { name: "Lavender", pic: "lavender" },
  { name: "Jasmine", pic: "wax-peony" },
  { name: "Cherry blossom", pic: "gypsophila" },
  { name: "Orange", pic: "orange-slice" },
  { name: "Lemon blossom", pic: "lemon-slice" },
  { name: "Vanilla", pic: "bunny-tail" },
  { name: "Cinnamon", pic: "cinnamon" },
  { name: "Sandalwood", pic: "leaf-brown" },
  { name: "Green tea matcha", pic: "matcha" },
  { name: "Sea salt", pic: "starfish" },
  { name: "Aqua cool", pic: "scallop" },
  { name: "Fresh", pic: "fern" },
];

/** Scents offered for candles. Twelve, so the buttons always fill their rows. */
export const CANDLE_SCENTS = SCENTS.filter((s) => s.name !== "Sea salt");

export const CONTACT = {
  whatsapp: "919819280642", // country code + number, digits only
  phoneLabel: "+91 98192 80642",
  email: "sparkuppcandles@gmail.com",
  instagram: "spark._upp",
  area: "Kandivali West, Mumbai",
};

/** How long each kind of candle burns, for example "about 4 hours". Empty ones stay hidden on the published site. */
export const BURN = [
  { name: "Tealights", hours: "" },
  { name: "Jar candles", hours: "" },
  { name: "Pillars and moulded candles", hours: "" },
];

/** Delivery facts, written to finish these sentences. Leave empty to say we'll confirm in the chat. */
export const DELIVERY = {
  areas: "", // We deliver to ... ("all of India.")
  cost: "", // Delivery is ... ("₹80, or free above ₹999.")
  time: "", // Usually ... ("5 to 7 days after you confirm.")
};

/** Paste the Google Apps Script web app link here to switch on order tracking.
    Steps are in orders-backend/SETUP.md. Ordering works without it. */
export const ORDERS_URL = "";
