"use client";

import { FABRICS } from "@/lib/fabrics";
import { prefersReducedMotion } from "@/lib/webgl";
import { useFabric } from "./FabricContext";
import { PhotoLoupe } from "./PhotoLoupe";
import { prefetchFabric } from "./three/fabricMaterial";

export function Collection() {
  const { setFabric } = useFabric();
  const hang = (id: string) => {
    const f = FABRICS.find((x) => x.id === id)!;
    setFabric(f);
    document.getElementById("window")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  return (
    <section className="band" id="collection">
      <div className="wrap">
        <div className="head">
          <h2>Eight colourways</h2>
          <p className="muted">From chalk and sand to bronze-flecked black. Every one can be hung at the window below to see how much light it keeps out.</p>
        </div>
        <div className="grid">
          {FABRICS.map((f) => (
            <article className="card" key={f.id} onPointerEnter={() => prefetchFabric(f)}>
              <PhotoLoupe src={f.thumb} alt={`Utah in ${f.name}`} zoom={2.5} />
              <div className="tx">
                <h3>{f.name}</h3>
                <p className="spec">{f.note}</p>
                <button type="button" onClick={() => hang(f.id)}>Hang it at the window</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
