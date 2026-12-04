"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasWebGL, prefersReducedMotion } from "@/lib/webgl";

const IntroScene = dynamic(() => import("./three/IntroScene"), { ssr: false });

type Mode = "pending" | "gl" | "css" | "gone";

/**
 * The page arrives behind closed curtains. A flat CSS curtain is in the server HTML,
 * so nothing flashes; the 3D curtain replaces it once ready, then draws open.
 * Without WebGL the CSS halves slide apart instead.
 */
export function IntroCurtain() {
  const [mode, setMode] = useState<Mode>("pending");
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const [opening, setOpening] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return setMode("gone");
    if (!hasWebGL()) return setMode("css");
    setMode("gl");
    // If the 3D layer hasn't shown up in time (slow network), fall back to the CSS curtain.
    const t = setTimeout(() => setMode((m) => (m === "gl" && !readyRef.current ? "css" : m)), 7000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (mode !== "css") return;
    const a = requestAnimationFrame(() => setOpening(true));
    const t = setTimeout(() => setMode("gone"), 1800);
    return () => {
      cancelAnimationFrame(a);
      clearTimeout(t);
    };
  }, [mode]);

  const onReady = useCallback(() => {
    readyRef.current = true;
    setReady(true);
    const go = () => setTimeout(() => setOpening(true), 500);
    if (document.fonts?.ready) document.fonts.ready.then(go);
    else go();
  }, []);

  const onOpened = useCallback(() => {
    setFading(true);
    setTimeout(() => setMode("gone"), 750);
  }, []);

  if (mode === "gone") return null;

  const cls = ["intro", ready && "gl", opening && "go", opening && mode === "css" && "css-open", fading && "done"].filter(Boolean).join(" ");
  return (
    <div className={cls} aria-hidden="true">
      <div className="vh l" />
      <div className="vh r" />
      {mode === "gl" && (
        <div className="intro-gl">
          <IntroScene opening={opening} onReady={onReady} onOpened={onOpened} />
        </div>
      )}
      <div className="brand">
        <b>Halden</b>
        <span>Curtains &amp; drapery, made to measure</span>
      </div>
    </div>
  );
}
