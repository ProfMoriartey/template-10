export type Fabric = {
  id: string;
  name: string;
  /** Base colour of the cloth. */
  color: string;
  /** Colour of the velvet-like sheen at glancing angles. */
  sheen: string;
  roughness: number;
  /** 1 = opaque; below 1 the cloth is see-through (sheers). */
  opacity: number;
  /** How much daylight the cloth shuts out when fully drawn, 0..1. Drives how dark the site gets. */
  block: number;
  spec: string;
};

// Sample range. Replace with the real collection (and add photo textures per fabric).
export const FABRICS: Fabric[] = [
  { id: "indigo", name: "Indigo velvet", color: "#24337a", sheen: "#9fb0ff", roughness: 0.8, opacity: 1, block: 1, spec: "Cotton velvet, 520 g/m², blackout lined" },
  { id: "garnet", name: "Garnet velvet", color: "#6b1a2c", sheen: "#ff9aa8", roughness: 0.8, opacity: 1, block: 0.95, spec: "Cotton velvet, 520 g/m², interlined" },
  { id: "ochre", name: "Ochre linen", color: "#c58b2a", sheen: "#ffe2a0", roughness: 0.95, opacity: 1, block: 0.7, spec: "Washed linen, 310 g/m², cotton lined" },
  { id: "slate", name: "Slate wool", color: "#4b5466", sheen: "#c9d2e6", roughness: 0.9, opacity: 1, block: 0.9, spec: "Wool twill, 400 g/m², thermal lined" },
  { id: "voile", name: "Sheer voile", color: "#f1f0ea", sheen: "#ffffff", roughness: 0.6, opacity: 0.55, block: 0.3, spec: "Polyester voile, 90 g/m², unlined" },
];

export const fabricById = (id: string) => FABRICS.find((f) => f.id === id) ?? FABRICS[0];
