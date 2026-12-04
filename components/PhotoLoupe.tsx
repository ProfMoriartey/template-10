"use client";

import { useState, type PointerEvent } from "react";

type Props = { src: string; alt: string; zoom?: number };

/** The studio photograph with a magnifier that follows the pointer (or finger). */
export function PhotoLoupe({ src, alt, zoom = 3 }: Props) {
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    setLens({ x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height });
  };
  return (
    <div className="loupe" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setLens(null)}>
      <img src={src} alt={alt} width={1215} height={810} loading="lazy" draggable={false} />
      {lens && (
        <div
          className="lens"
          aria-hidden="true"
          style={{
            left: `${lens.x * 100}%`,
            top: `${lens.y * 100}%`,
            backgroundImage: `url(${src})`,
            backgroundSize: `${zoom * 100}% auto`,
            backgroundPosition: `${lens.x * 100}% ${lens.y * 100}%`,
          }}
        />
      )}
    </div>
  );
}
