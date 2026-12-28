import { useState, type FormEvent } from "react";
import { photo } from "./catalogue";
import { sendNote, whatsappLink } from "./orders";

const CHANGES = ["Fragrance", "Wax colour", "Name or quote", "Jar or shape", "Flowers inside", "Gift packing"];

/** Write to us: a text box, a few things to tick, one button. */
export default function Custom() {
  const [picked, setPicked] = useState<string[]>([]);
  const [sent, setSent] = useState("");
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const idea = new FormData(e.currentTarget).get("idea");
    const text = ["Hi SparkUpp! I'd like a custom candle.", "", ...(picked.length ? [`To customise: ${picked.join(", ")}`] : []), `My idea: ${idea}`].join("\n");
    setSent(sendNote(e, "A custom candle", text));
  };
  return (
    <section className="wrap custom" id="custom" aria-labelledby="custom-h">
      <div className="custom-card">
        <form onSubmit={send}>
          <h2 id="custom-h">Want it your way?</h2>
          <p>Tell us your idea and we’ll reply with a price.</p>
          <textarea name="idea" rows={4} maxLength={600} required aria-label="Your idea" placeholder="Mogra scent in an amber jar, with my parents’ wedding date on the label" />
          <div className="custom-picks" role="group" aria-label="What would you like to customise?">
            {CHANGES.map((c) => <button type="button" key={c} aria-pressed={picked.includes(c)} onClick={() => setPicked((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]))}>{c}</button>)}
          </div>
          <button className="btn wide">Send on WhatsApp</button>
          <small>Prefer email? <button className="link" value="email">Email us instead</button></small>
          {sent && <p role="status">WhatsApp has opened with your idea. If it didn’t, <a className="link" href={whatsappLink(sent)} target="_blank" rel="noopener">open it here</a>.</p>}
        </form>
        <img {...photo("candle-custom", [480, 860])} alt="Amber jar candle with a SparkUpp label, cinnamon sticks and fairy lights" sizes="(min-width: 900px) 45vw, 100vw" loading="lazy" />
      </div>
    </section>
  );
}
