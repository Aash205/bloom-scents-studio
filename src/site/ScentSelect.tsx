import { CANDLE_SCENTS } from "./config";

/** Fragrance dropdown, the same one on every candle, in its window and in the bag. The candle's own scent comes first. */
export function ScentSelect({ own, value, onChange, label }: { own: string; value: string; onChange: (s: string) => void; label?: string }) {
  return (
    <select className="scent-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {!CANDLE_SCENTS.some((s) => s.name === own) && <option value={own}>{/choice|customisable/i.test(own) ? "Decide in the chat" : own}</option>}
      {CANDLE_SCENTS.map((s) => <option key={s.name}>{s.name}</option>)}
    </select>
  );
}
