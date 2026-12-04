import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";

export type FabricMaps = { albedo: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture };

const loader = new THREE.TextureLoader();
const cache = new Map<string, Promise<FabricMaps>>();

const load = (url: string, srgb: boolean) =>
  loader.loadAsync(url).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });

/** Loads (once) the three texture maps of a colourway. */
export function loadFabricMaps(f: Fabric): Promise<FabricMaps> {
  let p = cache.get(f.id);
  if (!p) {
    p = Promise.all([load(f.textures.albedo, true), load(f.textures.normal, false), load(f.textures.orm, false)]).then(
      ([albedo, normal, orm]) => ({ albedo, normal, orm }),
    );
    p.catch(() => cache.delete(f.id));
    cache.set(f.id, p);
  }
  return p;
}

/** Warm the cache for a colourway the visitor is likely to pick next. */
export const prefetchFabric = (f: Fabric) => void loadFabricMaps(f).catch(() => {});

/**
 * Physically based cloth: woven colour, thread relief (normal map), roughness and metallic yarn
 * (orm: G = roughness, B = metalness), a soft sheen across the pile, and per-vertex shading
 * (fold occlusion) supplied by the geometry.
 */
export function createFabricMaterial() {
  return new THREE.MeshPhysicalMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 1,
    metalness: 1,
    sheen: 0.3,
    sheenRoughness: 0.6,
    normalScale: new THREE.Vector2(0.85, 0.85),
  });
}

const sheenFor = (f: Fabric) => new THREE.Color(f.color).lerp(new THREE.Color("#ffffff"), 0.25);

/** Puts a colourway on a material. Each material gets its own texture copies so it can set its own tiling. */
export function applyFabric(m: THREE.MeshPhysicalMaterial, f: Fabric, maps: FabricMaps | null, repeat: THREE.Vector2, anisotropy: number) {
  for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.dispose();
  m.sheenColor.copy(sheenFor(f));
  if (!maps) {
    m.map = m.normalMap = m.roughnessMap = m.metalnessMap = m.emissiveMap = null;
    m.color.set(f.color);
    m.metalness = 0;
    m.roughness = 0.85;
  } else {
    const copy = (t: THREE.Texture) => {
      const c = t.clone();
      c.repeat.copy(repeat);
      c.anisotropy = anisotropy;
      c.needsUpdate = true;
      return c;
    };
    m.map = copy(maps.albedo);
    m.normalMap = copy(maps.normal);
    m.roughnessMap = m.metalnessMap = copy(maps.orm);
    m.emissiveMap = m.map;
    m.color.set("#ffffff");
    m.metalness = 1;
    m.roughness = 1;
  }
  m.needsUpdate = true;
}

/** Re-tiles a material's maps (they share one repeat). */
export function setRepeat(m: THREE.MeshPhysicalMaterial, repeat: THREE.Vector2) {
  for (const t of [m.map, m.normalMap, m.roughnessMap]) t?.repeat.copy(repeat);
}
