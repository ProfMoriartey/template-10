"use client";

import { FABRICS } from "@/lib/fabrics";
import { prefetchFabric } from "./three/fabricMaterial";
import { useFabric } from "./FabricContext";

/** Round woven swatches of every Utah colourway; picking one changes it everywhere on the page. */
export function ColourwayPicker({ label = "Utah colourway", compact = false }: { label?: string; compact?: boolean }) {
  const { fabric, setFabric } = useFabric();
  return (
    <div className={`picker${compact ? " compact" : ""}`} role="group" aria-label={label}>
      {FABRICS.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={f.id === fabric.id}
          onClick={() => setFabric(f)}
          onPointerEnter={() => prefetchFabric(f)}
          onFocus={() => prefetchFabric(f)}
        >
          <i style={{ backgroundImage: `url(${f.textures.swatch})`, backgroundColor: f.color }} />
          <span>{f.name}</span>
        </button>
      ))}
    </div>
  );
}
