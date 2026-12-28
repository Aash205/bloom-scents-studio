// Home page and shop pictures that need composing. Originals in ../photos are only read. Run: node scripts/scenes.mjs
import sharp from "sharp";
const P = "../photos/", FULL = "src/site/full/", SL = "src/site/slides/";
const save = async (img, name) => {
  const b = await img.png().toBuffer();
  for (const w of [360, 760]) await sharp(b).resize({ width: w, height: w, fit: "cover" }).webp({ quality: 84 }).toFile(`${FULL}${name}-${w}.webp`);
};
const part = async (file, [l, t, w, h]) => {
  const { data, info } = await sharp(P + file, { failOn: "none" }).rotate().toBuffer({ resolveWithObject: true });
  return sharp(data).extract({ left: Math.round(l * info.width), top: Math.round(t * info.height), width: Math.floor(w * info.width), height: Math.floor(h * info.height) });
};

/* First screen: one jar and one moulded photo for each theme */
for (const [name, file, box, light] of [
  ["jar-dark", "Jar/edit/Generated Image October 13, 2025 - 9_47PM.png", [0, 0.08, 1, 0.8], {}],
  ["jar-light", "Jar/IMG-20240107-WA0058.jpg", [0, 0.1, 1, 0.8], { brightness: 1.06, saturation: 0.9 }],
  ["mould-dark", "Botanical/EDIT/Generated Image September 20, 2025 - 6_21PM.png", [0, 0.13, 1, 0.82], {}],
  ["mould-light", "Pillar/edit/Generated Image October 14, 2025 - 10_01PM.png", [0, 0, 1, 0.93], {}],
]) {
  const i = await (await part(file, box)).modulate(light).webp({ quality: 88 }).toFile(`${SL}${name}.webp`);
  console.log(name, i.width, i.height);
}

/* Four fresheners laid back on the dark wood they were photographed on */
const strip = await (await part("Wax Sachets/IMG-20241015-WA0032.jpg", [0, 0, 1, 0.3])).toBuffer({ resolveWithObject: true });
const { width: w, height: h } = strip.info;
const flip = await sharp(strip.data).flip().toBuffer();
const N = 1100;
const wood = await sharp({ create: { width: w, height: h * 3, channels: 3, background: "#322" } })
  .composite([strip.data, flip, strip.data].map((input, i) => ({ input, left: 0, top: i * h }))).png().toBuffer()
  .then((b) => sharp(b).resize(N, N, { fit: "cover" }).modulate({ brightness: 0.95 }).toBuffer());
for (const [id, turn] of [["strawflower", -7], ["blush", 6], ["bunny", -5], ["spice", 7]]) {
  const cut = await sharp(`src/site/hero/${id}.webp`).resize({ height: 900, width: 760, fit: "inside" }).rotate(turn, { background: "#0000" }).png().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = cut.info;
  const shade = async (blur, dim) => sharp({ create: { width: W + 120, height: H + 120, channels: 4, background: "#0000" } })
    .composite([{ input: await sharp({ create: { width: W, height: H, channels: 3, background: "#080303" } }).joinChannel(await sharp(cut.data).extractChannel(3).linear(dim, 0).toBuffer()).png().toBuffer(), left: 60, top: 60 }])
    .png().toBuffer().then((b) => sharp(b).blur(blur).png().toBuffer());
  const x = Math.round((N - W) / 2), y = Math.round((N - H) / 2);
  await save(sharp(wood).composite([{ input: await shade(26, 0.7), left: x - 60 + 22, top: y - 60 + 26 }, { input: await shade(5, 0.8), left: x - 60 + 5, top: y - 60 + 6 }, { input: cut.data, left: x, top: y }]), `own-${id}`);
}

/* The navy gift box, lifted off red velvet and set on the same dark wood, close up */
const LID = "151,309 464,117 677,430 676,440 331,643 326,640", BOX = "594,134 1058,155 1053,572 577,547", NECK = "1040,388 1057,386 1066,408 1060,428 1040,430";
const svg = (inner) => Buffer.from(`<svg width="1184" height="864">${inner}</svg>`);
const cutBox = await sharp(P + "Hamper/EDIT/Generated Image September 22, 2025 - 2_25PM.png").ensureAlpha()
  .composite([{ input: await sharp(svg([LID, BOX, NECK].map((p) => `<polygon points="${p}" fill="#fff"/>`).join(""))).blur(0.7).png().toBuffer(), blend: "dest-in" }]).png().toBuffer();
const under = (dx, dy, blur, o) => sharp(svg(`<g fill="#0a0403" fill-opacity="${o}" transform="translate(${dx} ${dy})"><polygon points="${LID}"/><polygon points="${BOX}"/></g>`)).blur(blur).png().toBuffer();
const gift = await sharp(await sharp(wood).resize(1184, 864, { fit: "cover" }).modulate({ brightness: 1.15 }).toBuffer())
  .composite([{ input: await under(20, 24, 18, 0.65) }, { input: await under(5, 6, 4, 0.7) }, { input: cutBox }]).png().toBuffer();
await save(sharp(gift).extract({ left: 236, top: 62, width: 660, height: 660 }), "gift-office");
await sharp(await (await part("Hamper/20240921_140632.jpg", [0.02, 0.1, 0.96, 0.62])).toBuffer()).resize(1100, 1100, { fit: "cover" }).modulate({ brightness: 1.04, saturation: 0.9 }).toBuffer().then((b) => save(sharp(b), "gift-wedding"));
