// Crops the best originals for the home page, at two sizes. Run: node scripts/home-photos.mjs
// Each line: name, source, crop as [left, top, width, height] in fractions of the (upright) photo.
import sharp from "sharp";
import fs from "fs";
import path from "path";
const P = "../photos/", OUT = "src/site/home/";
fs.mkdirSync(OUT, { recursive: true });
const M = P + "made/";
const JOBS = [
  // Opening and occasions: graded to one warm light and framed alike by scripts/grade-photos.py.
  // The freshener is our own, set on a dark wood photo from Unsplash (F_mQy6Z0vow)
  ["t-botanical", M + "open-botanical.png"], ["t-jar", M + "open-jar.png"], ["t-freshener", M + "open-freshener.png"],
  ...["diwali", "christmas", "valentine", "rakhi", "baby"].map((n) => ["occ-" + n, M + "occ-" + n + ".png"]),
  // Gifts, square. Office box: Unsplash QFHN8XN923I. Wedding table: Unsplash hYkOoi7z9sA
  ...["office", "wedding", "baby", "festival"].map((n) => ["gift-" + n, M + "gift-" + n + ".png"]),
  // The label that goes on the 3D jar
  ["label", P + "misc to be sorted/Winter Story.png", [0.06, 0.155, 0.88, 0.77]],
];
await Promise.all(JOBS.map(async ([name, src, c]) => {
  if (!fs.existsSync(src)) return console.log("missing", name, src);
  const { data, info } = await sharp(src).rotate().toBuffer({ resolveWithObject: true });
  let s = sharp(data);
  if (c) s = s.extract({ left: Math.round(c[0] * info.width), top: Math.round(c[1] * info.height), width: Math.floor(c[2] * info.width), height: Math.floor(c[3] * info.height) });
  // The printed label is very fine; a touch heavier stays readable when small
  if (name === "label") s = sharp(await s.flatten({ background: "#fff" }).png().toBuffer()).greyscale().blur(1.4).linear(2.6, -408);
  const shape = name.startsWith("t-") ? 4 / 3 : null;
  const cut = await s.png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  for (const w of [480, 960]) {
    const W = Math.min(w, shape ? Math.max(cut.info.width, 760) : cut.info.width);
    await sharp(cut.data).resize({ width: W, ...(shape && { height: Math.round(W * shape), fit: "cover" }) }).sharpen({ sigma: 0.6 }).webp({ quality: 84 }).toFile(`${OUT}${name}-${w}.webp`);
  }
}));
console.log(fs.readdirSync(OUT).length, "files", path.resolve(OUT));
