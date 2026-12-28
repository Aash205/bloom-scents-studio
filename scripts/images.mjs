// Shrinks the workshop and packaging photos to small, fast WebP files.
// Run with: npm run images
// Product pictures are made by scripts/cutouts.py instead.
import sharp from "sharp";
import { mkdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const OUT = "src/site/img";
const WIDTHS = [480, 900];
mkdirSync(OUT, { recursive: true });

const jobs = [];
// Workshop photos live outside the repo, so they are skipped if missing.
const extra = {
  "making-table": "../photos/Wax Sachets/20241014_210409.jpg",
  "gift-boxes": "../photos/Wax Sachets/IMG-20240223-WA0000.jpg",
  "gift-bag": "../photos/Wax Sachets/IMG-20241015-WA0009.jpg",
};
for (const [name, src] of Object.entries(extra)) if (existsSync(src)) jobs.push([src, name]);

let before = 0, after = 0;
await Promise.all(jobs.map(async ([src, name]) => {
  before += statSync(src).size;
  for (const w of WIDTHS) {
    const info = await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toFile(join(OUT, `${name}-${w}.webp`));
    after += info.size;
  }
}));
console.log(`${jobs.length} photos: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB (both sizes)`);
