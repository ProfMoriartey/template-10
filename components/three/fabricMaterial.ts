import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";

/** A fine woven texture drawn on a canvas; tinted by the material colour. */
export function weaveTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    g.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.07})`;
    g.fillRect(x, 0, 1, 256);
  }
  for (let y = 0; y < 256; y += 2) {
    g.fillStyle = `rgba(0,0,0,${0.02 + Math.random() * 0.05})`;
    g.fillRect(0, y, 256, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 12);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createFabricMaterial(map: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({ map, side: THREE.DoubleSide, sheen: 1, sheenRoughness: 0.42 });
}

export function paintFabric(m: THREE.MeshPhysicalMaterial, f: Fabric) {
  m.color.set(f.color);
  m.sheenColor.set(f.sheen);
  m.roughness = f.roughness;
  m.transparent = f.opacity < 1;
  m.opacity = f.opacity;
  m.depthWrite = f.opacity >= 1;
  m.needsUpdate = true;
}
