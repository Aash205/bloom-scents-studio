import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Mark } from "./style";
import { still, useLook } from "./look";

/* How a freshener is made, drawn and moved by one timeline. No photos.
   Everything shares one 640 by 720 drawing: the wax hangs from a hole at 320, 385. */

const STEPS = [
  ["We melt and pour", "Scented wax goes into the mould slowly, by hand."],
  ["Flowers go in while it’s warm", "Each one is placed by eye, so no two come out the same."],
  ["We tie the cord", "Once it has set, it gets its string and one last look."],
  ["Then it’s yours to hang, or light", "Fresheners for the wardrobe. Candles for the evening."],
];

/** The jug tips by itself. Its spout is the pivot of the pour. */
const Jug = () => (
  <g>
    <path className="jug-in" d="M-36 -56 Q34 -64 28 4 Q22 58 -42 50" />
    <path className="jug" d="M-188 -92 L-150 -72 L-138 76 Q-136 90 -122 90 L-58 90 Q-44 90 -42 76 L-28 -80 Q-90 -66 -128 -80 Z" />
    <path className="jug-rim" d="M-188 -92 Q-120 -66 -28 -80" />
    <path className="jug-line" d="M-143 -8 Q-90 6 -36 -10" />
  </g>
);

export const Bloom = () => (
  <g>
    {[[46, 15, "#7c1f2e"], [35, 13, "#a3323a"], [24, 11, "#c65443"], [13, 8, "#e39a5c"]].map(([r, n, c], ring) => (
      <g key={ring} fill={c as string}>
        {Array.from({ length: n as number }, (_, i) => <ellipse key={i} cx="0" cy={-(r as number) * 0.62} rx={(r as number) * 0.17 + 1.500} ry={(r as number) * 0.4} transform={`rotate(${(i * 360) / (n as number) + ring * 11})`} />)}
      </g>
    ))}
    <circle r="6" fill="#6d3a1c" />
  </g>
);
export const Sprig = () => (
  <g className="sprig">
    <path d="M0 74 Q-6 30 -2 -34" />
    {[-30, -14, 2, 18, 34].map((y, i) => <g key={y}><path className="leaf" d={`M-3 ${y + 8} q-24 ${-6 - i} -${17 + i * 2.500} -22 q19 -1 ${17 + i * 2.500} 22`} /><path className="leaf" d={`M-3 ${y + 8} q24 ${-6 - i} ${17 + i * 2.500} -22 q-19 -1 -${17 + i * 2.500} 22`} /></g>)}
  </g>
);
export const Buds = () => <g>{[[0, 0], [16, -14], [-13, -18], [5, -34], [22, -40], [-8, -48]].map(([x, y]) => <g key={`${x},${y}`} transform={`translate(${x} ${y})`}><g className="bud"><circle r="6.500" fill="#e2b04a" /><circle r="2.600" fill="#a8702a" /></g></g>)}</g>;

export const Flame = ({ x, y, s = 1, name }: { x: number; y: number; s?: number; name: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className={`${name} lit`}>
      <circle className="halo" r="92" cy="-20" />
      <g className="flame"><path fill="#f0a13c" d="M0 4 C-15 0 -15 -20 -5 -34 C-1 -41 1 -48 1 -56 C9 -44 16 -28 14 -14 C13 -3 7 4 0 4Z" /><path fill="#ffe6a6" d="M0 3 C-8 0 -8 -12 -2 -20 C1 -25 2 -28 2 -32 C7 -24 9 -15 8 -8 C7 -2 4 3 0 3Z" /></g>
    </g>
  </g>
);

function build(svg: SVGSVGElement) {
  const q = gsap.utils.selector(svg);
  const t = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
  gsap.set(q(".jugger"), { x: 620, y: -120 });
  gsap.set(q(".tilt"), { rotation: 12, svgOrigin: "-90 0" });
  gsap.set(q(".stream"), { scaleY: 0, svgOrigin: "320 236" });
  gsap.set(q(".fill"), { y: 272 });
  gsap.set(q(".bloom"), { x: 380, y: -90, rotation: -150, scale: 1.250 });
  gsap.set(q(".sprig-a"), { x: 250, y: -110, rotation: 60, scale: 1.200 });
  gsap.set(q(".bud"), { y: -560, autoAlpha: 0 });
  gsap.set(q(".hole, .bow, .lit, .ember"), { autoAlpha: 0 });
  gsap.set(q(".cords path, .cord-up path, .curl"), { strokeDasharray: 1, strokeDashoffset: 1 });
  gsap.set(q(".table"), { y: 300 });

  // 1. Pour
  t.addLabel("s0", 0)
    .to(q(".jugger"), { x: 470, y: 186, duration: 1.200, ease: "power3.out" }, 0)
    .to(q(".tilt"), { rotation: -42, duration: 1 }, 0.700)
    .to(q(".stream"), { scaleY: 1, duration: 0.450, ease: "power1.in" }, 1.550)
    .to(q(".fill"), { y: 0, duration: 2.300, ease: "none" }, 1.900)
    .set(q(".stream"), { svgOrigin: "320 640" }, 4)
    .to(q(".stream"), { scaleY: 0, duration: 0.350, ease: "power1.in" }, 4.010)
    .to(q(".tilt"), { rotation: 8, duration: 0.700 }, 4)
    .to(q(".jugger"), { x: 660, y: -160, duration: 1, ease: "power2.in" }, 4.500);
  // 2. Flowers float down and settle
  t.addLabel("s1", 5.400)
    .to(q(".bloom"), { y: 556, duration: 1.700, ease: "sine.out" }, 5.400)
    .to(q(".bloom"), { x: 320, duration: 1.700, ease: "back.out(2.2)" }, 5.400)
    .to(q(".bloom"), { rotation: 0, scale: 1, duration: 1.700, ease: "power2.out" }, 5.400)
    .to(q(".sprig-a"), { y: 462, duration: 1.700, ease: "sine.out" }, 6.500)
    .to(q(".sprig-a"), { x: 296, duration: 1.700, ease: "back.out(2.4)" }, 6.500)
    .to(q(".sprig-a"), { rotation: -4, scale: 1, duration: 1.700, ease: "power2.out" }, 6.500)
    .to(q(".bud"), { autoAlpha: 1, duration: 0.200, stagger: 0.110 }, 7.700)
    .to(q(".bud"), { y: 0, duration: 1.100, ease: "power2.out", stagger: 0.110 }, 7.700);
  // 3. The cord threads and ties itself
  t.addLabel("s2", 10)
    .to(q(".tray"), { y: 460, duration: 1, ease: "power2.in" }, 10)
    .to(q(".hole"), { autoAlpha: 1, duration: 0.300 }, 10.600)
    .to(q(".cords path"), { strokeDashoffset: 0, duration: 1 }, 10.900)
    .to(q(".cords path"), { strokeDashoffset: 1, duration: 0.700 }, 12)
    .to(q(".bow"), { autoAlpha: 1, duration: 0.150 }, 12.100)
    .from(q(".bow"), { scale: 0, svgOrigin: "320 338", duration: 0.900, ease: "back.out(1.7)" }, 12.100)
    .to(q(".cord-up path"), { strokeDashoffset: 0, duration: 0.900 }, 12.500);
  // 4. Home: a spark flies in and lights both candles
  const spark = (x: number, y: number, at: number) =>
    t.to(q(".ember"), { x, duration: 1, ease: "sine.inOut" }, at).to(q(".ember"), { y: y - 90, duration: 0.550, ease: "sine.out" }, at).to(q(".ember"), { y, duration: 0.450, ease: "sine.in" }, at + 0.550);
  t.addLabel("s3", 14)
    .to(q(".night"), { opacity: 0.500, duration: 1.600 }, 14)
    .to(q(".fresh"), { scale: 0.720, svgOrigin: "320 0", duration: 1.300 }, 14)
    .to(q(".table"), { y: 0, duration: 1.200, ease: "power3.out" }, 14.300)
    .set(q(".ember"), { x: -30, y: 420 }, 15)
    .to(q(".ember"), { autoAlpha: 1, duration: 0.200 }, 15.100);
  spark(164, 500, 15.200);
  t.to(q(".flame-a"), { autoAlpha: 1, duration: 0.350 }, 16.150);
  spark(485, 430, 16.500);
  t.to(q(".flame-b"), { autoAlpha: 1, duration: 0.350 }, 17.450)
    .to(q(".ember"), { autoAlpha: 0, duration: 0.200 }, 17.500)
    .fromTo(q(".swing"), { rotation: 0, svgOrigin: "320 -30" }, { rotation: 4, duration: 0.900, ease: "sine.inOut" }, 15.300)
    .to(q(".swing"), { rotation: -3.500, duration: 1.500, ease: "sine.inOut" }, 16.200)
    .to(q(".swing"), { rotation: 2.600, duration: 1.500, ease: "sine.inOut" }, 17.700)
    .to(q(".swing"), { rotation: -1.800, duration: 1.500, ease: "sine.inOut" }, 19.200)
    .to(q(".swing"), { rotation: 0, duration: 1.300, ease: "sine.inOut" }, 20.700)
    .to(q(".curl"), { strokeDashoffset: 0, duration: 2.400, stagger: 0.350, ease: "sine.inOut" }, 17)
    .to(q(".curl"), { opacity: 0, duration: 1, stagger: 0.250 }, 20.500)
    .to({}, { duration: 1 }, 22);
  return t;
}
const FINAL = 20;

export default function Story() {
  const look = useLook("story");
  const scroll = look === "scroll" && !still();
  const box = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<gsap.core.Timeline>();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(() => !still());

  useEffect(() => {
    let t!: gsap.core.Timeline;
    const ctx = gsap.context(() => {
      t = build(svg.current!);
    }, box);
    line.current = t;
    const starts = [0, 1, 2, 3].map((n) => t.labels[`s${n}`]);
    const mark = () => setAt(starts.filter((s) => t.time() >= s - 0.010).length - 1);
    t.eventCallback("onUpdate", mark);
    if (still()) {
      t.time(FINAL);
      return () => ctx.revert();
    }
    if (scroll) {
      const f = () => {
        const r = box.current!.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
        gsap.to(t, { time: p * FINAL, duration: 0.500, ease: "power2.out", overwrite: true });
      };
      f();
      addEventListener("scroll", f, { passive: true });
      return () => {
        removeEventListener("scroll", f);
        gsap.killTweensOf(t);
        ctx.revert();
      };
    }
    t.repeat(-1).repeatDelay(1);
    return () => ctx.revert();
  }, [scroll]);

  // Plays only while it can be seen.
  useEffect(() => {
    if (scroll || still()) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && playing ? line.current?.play() : line.current?.pause()), { threshold: 0.250 });
    io.observe(svg.current!);
    return () => io.disconnect();
  }, [playing, scroll]);

  const go = (n: number) => {
    const t = line.current!;
    if (scroll) {
      const r = box.current!;
      const top = r.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (t.labels[`s${n}`] / FINAL) * (r.offsetHeight - innerHeight) + 4, behavior: "smooth" });
    } else if (still()) t.time([4, 9.800, 13.800, FINAL][n]);
    else t.time(t.labels[`s${n}`]);
  };

  return (
    <section ref={box} className={`story${scroll ? " by-scroll" : ""}`} aria-labelledby="story-h">
      <div className="story-in wrap">
        <div className="story-text">
          <h2 id="story-h">Hand-poured with love</h2>
          <ol>{STEPS.map(([t, d], n) => <li key={t} className={n === at ? "now" : ""}><button onClick={() => go(n)} aria-current={n === at ? "step" : undefined}><b>{t}</b><span>{d}</span></button></li>)}</ol>
          {!scroll && !still() && (
            <button className="icon play" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause the story" : "Play the story"}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? "M9 6v12M15 6v12" : "M8 5.500l10 6.500-10 6.500z"} /></svg>
            </button>
          )}
        </div>
        <svg ref={svg} className="story-pic" viewBox="0 0 640 720" role="img" aria-label="Drawing: wax pours into a mould, dried flowers settle in it, a cord ties itself, and two candles light up beside the hanging freshener">
          <defs>
            <clipPath id="st-arch"><path d="M20 720 V320 A300 300 0 0 1 620 320 V720 Z" /></clipPath>
            <clipPath id="st-wax"><rect x="240" y="350" width="160" height="290" rx="80" /></clipPath>
            <radialGradient id="st-halo"><stop offset="0" stopColor="#ffcf86" stopOpacity=".5" /><stop offset="1" stopColor="#ffcf86" stopOpacity="0" /></radialGradient>
          </defs>
          <g clipPath="url(#st-arch)">
            <rect className="arch" width="640" height="720" />
            <rect className="night" width="640" height="720" opacity="0" />
            <g className="tray"><rect className="mould" x="196" y="312" width="248" height="366" rx="26" /><rect className="cavity" x="240" y="350" width="160" height="290" rx="80" /></g>
            <rect className="stream" x="313" y="236" width="14" height="400" rx="7" />
            <g className="swing">
              <g className="fresh">
                <g className="cord-up cord"><path pathLength="1" d="M320 338 V-60" /></g>
                <g clipPath="url(#st-wax)"><g className="fill"><rect className="wax" x="230" y="346" width="180" height="300" /></g></g>
                <circle className="hole" cx="320" cy="385" r="9" />
                <g className="buds"><g transform="translate(354 480)"><Buds /></g></g>
                <g className="sprig-a"><Sprig /></g>
                <g className="bloom"><Bloom /></g>
                <g className="bow cord"><path d="M320 385 V338" /><path d="M320 338 C286 298 256 312 262 332 C268 350 300 346 320 338 C354 298 384 312 378 332 C372 350 340 346 320 338" /><path d="M320 338 Q300 356 288 378" /><path d="M320 338 Q340 356 352 378" /></g>
              </g>
            </g>
            <g className="cords cord"><path className="cord-l" pathLength="1" d="M320 385 Q316 330 262 300 Q222 280 206 236" /><path className="cord-r" pathLength="1" d="M320 385 Q324 330 378 300 Q418 280 434 236" /></g>
            <path className="curl" pathLength="1" d="M236 210 c-26 -30 22 -50 -4 -84 c-20 -28 14 -44 0 -70" />
            <path className="curl" pathLength="1" d="M412 250 c26 -30 -22 -50 4 -84 c20 -28 -14 -44 0 -70" />
            <g className="table">
              <rect className="top" y="664" width="640" height="80" />
              <Flame x={164} y={506} s={0.900} name="flame-a" />
              <path className="wick" d="M164 536 V506" />
              <rect className="glass" x="102" y="516" width="124" height="150" rx="15" />
              <rect className="glass-wax" x="110" y="546" width="108" height="113" rx="9" />
              <rect className="label" x="120" y="566" width="88" height="72" rx="3" />
              <svg x="142" y="572" width="46" height="58" className="label-mark"><Mark small /></svg>
              <Flame x={485} y={436} s={0.900} name="flame-b" />
              <path className="wick" d="M485 456 V436" />
              <rect className="pillar" x="437" y="452" width="96" height="214" rx="9" />
              {[453, 469, 485, 501, 517].map((x) => <path key={x} className="rib" d={`M${x} 460 V660`} />)}
              {[[454, 500, "#a3323a"], [508, 540, "#5d7a4f"], [470, 590, "#e2b04a"], [514, 622, "#a3323a"], [462, 640, "#5d7a4f"]].map(([x, y, c]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="7" ry="4" fill={c as string} transform={`rotate(${Number(y) % 70} ${x} ${y})`} />)}
            </g>
            <g className="ember"><circle className="halo" r="40" /><circle r="6" fill="#ffd98f" /></g>
            <g className="jugger"><g transform="scale(1.05)"><g className="tilt"><Jug /></g></g></g>
          </g>
        </svg>
      </div>
    </section>
  );
}
