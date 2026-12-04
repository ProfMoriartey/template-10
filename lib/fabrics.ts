import utah from "./generated/utah.json";

export type Metal = "warm" | "silver" | null;

export type Fabric = {
  id: string;
  collection: string;
  /** Colourway name. */
  name: string;
  /** Average colour of the cloth, from the texture pipeline. Used before textures load and in the UI. */
  color: string;
  /** 0..1 perceived lightness of the cloth. */
  lightness: number;
  metal: Metal;
  /** How much daylight the cloth shuts out when fully drawn, 0..1. Drives how dark the site gets. */
  block: number;
  note: string;
  textures: { albedo: string; normal: string; orm: string; swatch: string };
  photo: string;
  thumb: string;
};

type Meta = { color: string; lightness: number; metal: number };
const meta = utah as Record<string, Meta>;

// Utah colourways. Ids match public/fabrics/utah/<id>/ (see scripts/make_fabric_textures.py).
// Colourway names are working names taken from the colours; replace with the official ones.
const UTAH: { id: string; name: string; metal: Metal; block: number; note: string }[] = [
  { id: "ivory", name: "Ivory", metal: null, block: 0.72, note: "Chalk-white floats over a taupe ground." },
  { id: "sand", name: "Sand", metal: null, block: 0.68, note: "The softest of the range: warm greige with a pale fleck." },
  { id: "bark", name: "Bark", metal: null, block: 0.93, note: "Cream floats on espresso, the most graphic contrast." },
  { id: "pewter", name: "Pewter", metal: "silver", block: 0.9, note: "Grey-taupe with a cool metallic lustre on the folds." },
  { id: "graphite", name: "Graphite", metal: "silver", block: 0.94, note: "Charcoal with a silver thread that catches the light." },
  { id: "copper", name: "Copper", metal: "warm", block: 0.97, note: "Near-black, flecked with copper thread." },
  { id: "bronze", name: "Bronze", metal: "warm", block: 0.98, note: "Black ground with a bronze glint, quiet until the light moves." },
  { id: "onyx", name: "Onyx", metal: "warm", block: 0.98, note: "Deepest black, scattered with pale gold." },
];

const dir = (id: string) => `/fabrics/utah/${id}`;

export const FABRICS: Fabric[] = UTAH.map((f) => ({
  ...f,
  collection: "Utah",
  color: meta[f.id].color,
  lightness: meta[f.id].lightness,
  textures: {
    albedo: `${dir(f.id)}/albedo.webp`,
    normal: `${dir(f.id)}/normal.webp`,
    orm: `${dir(f.id)}/orm.webp`,
    swatch: `${dir(f.id)}/swatch.webp`,
  },
  photo: `${dir(f.id)}/photo.webp`,
  thumb: `${dir(f.id)}/thumb.webp`,
}));

export const fabricById = (id: string) => FABRICS.find((f) => f.id === id) ?? FABRICS[0];

/** Colourway the intro curtain is made of. */
export const INTRO_FABRIC = fabricById("copper");
