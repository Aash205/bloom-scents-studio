import { MARK, MARK_SMALL } from "./mark";

/** `lit` puts a small living flame inside the drawn one. */
export const Mark = ({ small, lit }: { small?: boolean; lit?: boolean }) => (
  <svg viewBox="14 2 72 92" aria-hidden="true" className={`mark${lit ? " mark-lit" : ""}`}>
    {lit && <><radialGradient id="mark-glow"><stop offset="0" stopColor="#f6a93f" stopOpacity=".9" /><stop offset=".45" stopColor="#f6a93f" stopOpacity=".32" /><stop offset="1" stopColor="#f6a93f" stopOpacity="0" /></radialGradient><circle className="mark-halo" cx="47" cy="34" r="46" fill="url(#mark-glow)" /><path className="mark-flame" d="M48.500 14 C44 21 40 26 41 33 C42 40 48 44 52 50 C57 44 58 36 55 28 C53 22 49 20 48.500 14Z" /></>}
    <path d={small ? MARK_SMALL : MARK} />
  </svg>
);
