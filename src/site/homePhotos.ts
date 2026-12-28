/* The home page's own photos, cut from the originals by scripts/home-photos.mjs. */
const files = import.meta.glob("./home/*.webp", { eager: true, import: "default" }) as Record<string, string>;
export const homeUrl = (name: string, w: 480 | 960 = 960) => files[`./home/${name}-${w}.webp`];
export const homePhoto = (name: string) => ({ src: homeUrl(name), srcSet: `${homeUrl(name, 480)} 480w, ${homeUrl(name)} 960w` });
