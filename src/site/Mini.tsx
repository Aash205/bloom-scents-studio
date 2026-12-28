import { useId, type CSSProperties } from "react";
import { HOLE, shapePath, WAXES, type Look, type Piece } from "./design";
import { flowerUrl } from "./flowers";

/** A flat drawing of a freshener, for previews. The designer itself uses the real 3D one.
    `build` drops the pieces on one after the other. */
export default function Mini({ look, pieces, build, cord }: { look: Pick<Look, "shape" | "wax">; pieces: Piece[]; build?: boolean; cord?: boolean }) {
  const id = useId();
  const swirl = WAXES.find((w) => w.hex === look.wax)?.swirl;
  const d = shapePath(look.shape);
  const y = -HOLE[look.shape];
  return (
    <svg className={`mini${build ? " build" : ""}`} viewBox={cord ? "-1.150 -2.200 2.300 3.450" : "-1.150 -1.150 2.300 2.320"} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#5a2a1a" stopOpacity=".2" /></linearGradient>
        <clipPath id={`${id}c`}><path d={d} clipRule="evenodd" /></clipPath>
      </defs>
      {cord && <path d={`M-.03 ${y}L-.012 -3M.03 ${y}L.012 -3`} stroke="#b4946c" strokeWidth=".034" fill="none" />}
      <g className="mini-wax">
        <path d={d} fill={look.wax} fillRule="evenodd" stroke={look.wax} strokeWidth=".04" strokeLinejoin="round" />
        {swirl && <g clipPath={`url(#${id}c)`} fill="none" stroke={swirl} strokeLinecap="round"><g className="mini-swirl">{[-0.8, -0.35, 0.1, 0.45, 0.85].map((v, i) => <path key={v} d={`M-1.100 ${v}q.500 ${i % 2 ? -0.35 : 0.3} 1.100 0t1.100 .1`} strokeWidth={0.07 + (i % 3) * 0.06} opacity={0.3 + (i % 2) * 0.2} />)}</g></g>}
        <path d={d} fill={`url(#${id}l)`} fillRule="evenodd" />
      </g>
      <circle cy={y} r=".055" fill="#6b4a35" />
      {pieces.map((p, i) => (
        <g key={p.id} transform={`translate(${p.x} ${-p.y}) rotate(${(-p.r * 180) / Math.PI})`}>
          <image className="mini-bit" style={{ "--i": i } as CSSProperties} href={flowerUrl(p.ref)} x={-p.s * 5} y={-p.s / 2} width={p.s * 10} height={p.s} />
        </g>
      ))}
    </svg>
  );
}
