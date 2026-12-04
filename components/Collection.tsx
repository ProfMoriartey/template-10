"use client";

import { FABRICS } from "@/lib/fabrics";
import { prefersReducedMotion } from "@/lib/webgl";
import { useFabric } from "./FabricContext";

export function Collection() {
  const { setFabric } = useFabric();
  return (
    <section className="band" id="collection">
      <div className="wrap">
        <div className="head">
          <h2>The collection</h2>
          <p className="muted">Five cloths to start from, each available lined, interlined or blackout. Pick one and hang it at the window below.</p>
        </div>
        <div className="grid">
          {FABRICS.map((f) => (
            <article className="card" key={f.id}>
              <div className={`sw${f.opacity < 1 ? " sheer" : ""}`} style={{ "--c": f.color } as React.CSSProperties} />
              <div className="tx">
                <h3>{f.name}</h3>
                <p className="spec">{f.spec}</p>
                <button
                  type="button"
                  onClick={() => {
                    setFabric(f);
                    document.getElementById("window")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth" });
                  }}
                >
                  Hang it at the window
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
