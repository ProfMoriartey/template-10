"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { FABRICS } from "@/lib/fabrics";
import { applyLight } from "@/lib/light";
import { hasWebGL } from "@/lib/webgl";
import { useFabric } from "./FabricContext";
import type { WindowControl } from "./three/WindowScene";

const WindowScene = dynamic(() => import("./three/WindowScene"), { ssr: false });

export function WindowRoom() {
  const { fabric, setFabric } = useFabric();
  const [gl, setGl] = useState<boolean | null>(null);
  const [active, setActive] = useState(false);
  const [slider, setSlider] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const drag = useRef<{ x0: number; c0: number; side: number; w: number } | null>(null);
  const control = useRef<WindowControl>({ target: 0, closed: 0, dragging: false, hover: { x: 0, y: 0, on: false }, view: { w: 1, h: 1 } });

  useEffect(() => setGl(hasWebGL()), []);

  // Only render the 3D scene while the window is on screen.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onLight = useCallback((daylight: number) => {
    if (readout.current) readout.current.textContent = `Daylight in the room: ${Math.round(daylight * 100)}%`;
  }, []);

  const setTarget = useCallback(
    (v: number) => {
      control.current.target = v;
      setSlider(Math.round(v * 100));
      if (gl === false) {
        control.current.closed = v;
        onLight(1 - applyLight(v, fabric.block));
      }
    },
    [gl, fabric.block, onLight],
  );

  // Without WebGL there is no render loop to re-apply the light when the fabric changes.
  useEffect(() => {
    if (gl === false) onLight(1 - applyLight(control.current.closed, fabric.block));
  }, [gl, fabric.block, onLight]);

  const toWorld = (e: PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    const { w, h } = control.current.view;
    return { x: ((e.clientX - b.left) / b.width - 0.5) * w, y: (0.5 - (e.clientY - b.top) / b.height) * h, b };
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const { x, b } = toWorld(e);
    drag.current = { x0: e.clientX, c0: control.current.target, side: x < 0 ? 1 : -1, w: b.width };
    control.current.dragging = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const { x, y } = toWorld(e);
    control.current.hover = { x, y, on: true };
    const d = drag.current;
    if (d) setTarget(Math.min(1, Math.max(0, d.c0 + (d.side * (e.clientX - d.x0)) / (d.w * 0.42))));
  };
  const onUp = () => {
    drag.current = null;
    control.current.dragging = false;
  };

  return (
    <section className="band room" id="window">
      <div className="wrap">
        <div className="copy">
          <h2>Draw the curtains. Watch the room change.</h2>
          <p className="muted">
            Drag either curtain across the window, or use the slider. Heavier cloth shuts out more daylight, and this page dims with it. A sheer only softens the light.
          </p>
          <div className="ctl">
            <label htmlFor="curtain-slider">
              Curtains <output ref={readout}>Daylight in the room: 100%</output>
            </label>
            <input id="curtain-slider" type="range" min={0} max={100} value={slider} onChange={(e) => setTarget(Number(e.target.value) / 100)} />
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setTarget(0)}>Open</button>
              <button type="button" className="btn" onClick={() => setTarget(1)}>Close</button>
            </div>
            <div className="chips" role="group" aria-label="Fabric at the window">
              {FABRICS.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={f.id === fabric.id} style={{ "--c": f.color } as React.CSSProperties} onClick={() => setFabric(f)}>
                  <i />
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`stage${gl === false ? " no3d" : ""}`} ref={stage}>
          <div className="win">
            <div className="sky" />
            <div className="sun" />
            <svg viewBox="0 0 400 180" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 90 Q80 40 170 80 T400 60 V180 H0Z" fill="#9cc0a0" />
              <path d="M0 130 Q120 90 230 120 T400 110 V180 H0Z" fill="#6f9c78" />
            </svg>
            <div className="bars" />
          </div>
          <div className="sill" />
          <div className="spill" />
          <div className="cssc l" />
          <div className="cssc r" />
          {gl && (
            <div
              className="gl"
              role="img"
              aria-label="Curtains at a window. Drag sideways to open or close them."
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onPointerLeave={() => (control.current.hover.on = false)}
            >
              <WindowScene fabric={fabric} control={control} active={active} onLight={onLight} />
            </div>
          )}
          <div className="hint">Drag the curtains</div>
        </div>
      </div>
    </section>
  );
}
