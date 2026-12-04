"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { hasWebGL } from "@/lib/webgl";
import { ColourwayPicker } from "./ColourwayPicker";
import { useFabric } from "./FabricContext";
import { PhotoLoupe } from "./PhotoLoupe";

const SwatchScene = dynamic(() => import("./three/SwatchScene"), { ssr: false });

/** Utah, close enough to touch: a live 3D swatch under a lamp that follows the pointer. */
export function UpClose() {
  const { fabric } = useFabric();
  const [gl, setGl] = useState<boolean | null>(null);
  const [active, setActive] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => setGl(hasWebGL()), []);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="band closeup" id="utah">
      <div className="wrap">
        <div className="cu-stage" ref={stage}>
          {gl === false ? (
            <img src={fabric.photo} alt={`Utah in ${fabric.name}, draped`} />
          ) : (
            gl && <SwatchScene fabric={fabric} active={active} />
          )}
          <p className="cu-hint">{gl === false ? "Studio photograph" : "Move to bring the lamp over the cloth. Press to touch it."}</p>
        </div>
        <div className="cu-side">
          <h2>Utah</h2>
          <p className="lead">
            A woven jacquard with a broken, flecked surface: raised floats over a fine ground, and in five colourways a metallic thread
            that stays quiet until the light moves across it.
          </p>
          <div className="cu-now" aria-live="polite">
            <b>{fabric.name}</b>
            <span>{fabric.note}</span>
          </div>
          <ColourwayPicker />
          <figure>
            <PhotoLoupe src={fabric.photo} alt={`Studio photograph of Utah in ${fabric.name}`} />
            <figcaption>Studio photograph. Hover or touch to magnify.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
