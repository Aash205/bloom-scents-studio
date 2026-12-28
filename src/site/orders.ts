import type { FormEvent } from "react";
import { CONTACT, ORDERS_URL } from "./config";
import type { Line } from "./bag";

export type Customer = { name: string; phone: string; area: string; note?: string };
export const STAGES = ["Received", "Confirmed", "Being made", "Sent", "Delivered"];
export type Tracked = { id: string; status: string; items: string; total: number; updated: string };

/** Easy to read aloud: no 0/O or 1/I/L. */
export function newOrderId() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return "SU-" + Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => abc[n % abc.length]).join("");
}

export const whatsappLink = (text: string) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
export const instagramLink = () => `https://ig.me/m/${CONTACT.instagram}`;

export const orderText = (id: string, lines: Line[], total: number, c: Customer) =>
  [
    `Hi SparkUpp! I'd like to order (${id}):`,
    "",
    ...lines.flatMap((l) => [`• ${l.qty} × ${l.name}, ${l.detail}: ₹${l.price * l.qty}`, ...(l.link ? [`  See the design: ${l.link}`] : [])]),
    "",
    `Total before delivery: ₹${total}`,
    "",
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Area: ${c.area}`,
    ...(c.note ? [`Note: ${c.note}`] : []),
  ].join("\n");

/** Adds the order to the Google Sheet. Returns false when tracking is not set up. */
export function saveOrder(id: string, via: string, lines: Line[], total: number, c: Customer) {
  if (!ORDERS_URL) return false;
  const items = lines.map((l) => `${l.qty} x ${l.name} (${l.detail})${l.link ? ` ${l.link}` : ""}`).join("; ");
  // The chat message still carries the whole order if this request fails.
  fetch(ORDERS_URL, { method: "POST", mode: "no-cors", keepalive: true, body: JSON.stringify({ id, via, items, total, ...c }) }).catch(() => {});
  return true;
}

export async function findOrder(id: string, last4: string): Promise<Tracked | null> {
  const r = await fetch(`${ORDERS_URL}?${new URLSearchParams({ id, last4 })}`);
  if (!r.ok) throw new Error("Tracking is not responding");
  const data = await r.json();
  return data.found ? data.order : null;
}

export type Remembered = { id: string; total: number; items: string };
export const myOrders = (): Remembered[] => {
  try {
    const v = JSON.parse(localStorage.getItem("su-orders") ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
export const rememberOrder = (o: Remembered) => localStorage.setItem("su-orders", JSON.stringify([o, ...myOrders()].slice(0, 8)));

/** Sends a written message by WhatsApp, or by email when the button pressed has value="email". Returns the text if WhatsApp was opened. */
export function sendNote(e: FormEvent<HTMLFormElement>, subject: string, text: string) {
  if (((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "email") {
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    return "";
  }
  window.open(whatsappLink(text), "_blank", "noopener");
  return text;
}
