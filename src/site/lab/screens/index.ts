import type { ComponentType } from "react";
import { HandOfCards, PhotoAndCards, ThreeCards } from "./First";

export type Option = { id: string; name: string; why: string; El: ComponentType<{ look: string }> };
/** Every part of the home page, with its own set of designs. More parts come back once the theme and opening are chosen. */
export const SCREENS: { id: string; name: string; options: Option[] }[] = [
  { id: "opening", name: "Opening", options: [
    { id: "three", name: "Three cards", why: "My pick. The words, then three reasons to buy a candle: home, festivals, gifts.", El: ThreeCards },
    { id: "photo", name: "Photo and two cards", why: "One candle leads. Festivals and gifts sit beside it, smaller.", El: PhotoAndCards },
    { id: "hand", name: "Hand of cards", why: "Five candles held like playing cards. The one under the mouse comes forward.", El: HandOfCards },
  ] },
];
