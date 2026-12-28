import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

/* Which version of each animation is showing. The first of each is the default. */
export const LOOKS = {
  hang: { name: "Hanging from", options: [["rod", "Wooden rod"], ["above", "The ceiling"]] },
  cards: { name: "Occasion cards", options: [["tilt", "Lean to mouse"], ["fan", "Hand of cards"], ["follow", "Follow mouse"]] },
  story: { name: "Story", options: [["auto", "Plays itself"], ["scroll", "Moves as you scroll"]] },
} as const;
export type LookId = keyof typeof LOOKS;

const listeners = new Set<() => void>();
const read = (id: LookId): string => (import.meta.env.DEV && sessionStorage.getItem(`su-look-${id}`)) || LOOKS[id].options[0][0];
export const setLook = (id: LookId, v: string) => {
  sessionStorage.setItem(`su-look-${id}`, v);
  listeners.forEach((f) => f());
};
export const useLook = (id: LookId) =>
  useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), () => read(id));

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Everything marked `data-tilt` inside the box leans towards the mouse; the nearest card comes forward. */
export function useTilt(box: RefObject<HTMLElement>, key?: string) {
  useEffect(() => {
    const el = box.current;
    if (!el || still() || !matchMedia("(hover: hover)").matches) return;
    let raf = 0, x = 0, y = 0;
    const draw = () => {
      raf = 0;
      for (const c of el.querySelectorAll<HTMLElement>("[data-tilt]")) {
        const r = c.getBoundingClientRect();
        const dx = (x - r.left - r.width / 2) / r.width, dy = (y - r.top - r.height / 2) / r.height;
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 1.7);
        const lim = (v: number) => Math.max(-0.6, Math.min(0.6, v)) * near;
        c.style.setProperty("--rx", `${(-lim(dy) * 13).toFixed(2)}deg`);
        c.style.setProperty("--ry", `${(lim(dx) * 13).toFixed(2)}deg`);
        c.style.setProperty("--z", `${(near * near * 34).toFixed(1)}px`);
        c.style.setProperty("--sx", `${((dx + 0.5) * 100).toFixed(0)}%`);
        c.style.setProperty("--sy", `${((dy + 0.5) * 100).toFixed(0)}%`);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      [x, y] = [e.clientX, e.clientY];
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const rest = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      el.querySelectorAll<HTMLElement>("[data-tilt]").forEach((c) => ["--rx", "--ry", "--z"].forEach((p) => c.style.removeProperty(p)));
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", rest);
    return () => {
      rest();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", rest);
    };
  }, [box, key]);
}

/** Coming from a link to one kind of product (Diwali, say) lands on those products, not on the big photo above them. */
export function useArrive(chosen: boolean) {
  const first = useRef(chosen);
  useEffect(() => {
    if (first.current) document.getElementById("shop")?.scrollIntoView();
  }, []);
}
