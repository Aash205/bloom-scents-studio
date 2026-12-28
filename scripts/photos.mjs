// Full product photos (backgrounds kept) for the shop. Run: node scripts/photos.mjs
import sharp from "sharp";
import fs from "fs";
import path from "path";
const out = "src/site/full/", A = "src/assets/";
fs.mkdirSync(out, { recursive: true });
const jobs = [];
for (const dir of ["sachets", "jar", "mould", "diwali", "christmas", "val", "hp", "rakshabandhan"])
  for (const f of fs.readdirSync(A + dir).filter((x) => /\.(png|jpe?g|webp)$/i.test(x))) {
    const key = `${dir}-${path.parse(f).name.toLowerCase()}`;
    for (const w of [360, 760]) jobs.push(sharp(`${A}${dir}/${f}`).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${out}${key}-${w}.webp`));
  }
await Promise.all(jobs);
console.log(jobs.length, "pictures");
