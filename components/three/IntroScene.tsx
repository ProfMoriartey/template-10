"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FABRICS } from "@/lib/fabrics";
import { easeInOutCubic } from "@/lib/curtain";
import { CurtainPair, type CurtainDrive } from "./CurtainPair";

const DURATION = 2.6;

function Rig({ startAt, onOpened }: { startAt: { current: number | null }; onOpened: () => void }) {
  const drive = useRef<CurtainDrive>({ open: 0, wind: 0.35, hover: { x: 0, y: 0, strength: 0 } });
  const hoverTarget = useRef(0);
  const done = useRef(false);
  const viewport = useThree((s) => s.viewport);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      drive.current.hover.x = (e.clientX / innerWidth - 0.5) * viewport.width;
      drive.current.hover.y = (0.5 - e.clientY / innerHeight) * viewport.height;
      hoverTarget.current = 1;
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, [viewport.width, viewport.height]);

  useFrame((state, delta) => {
    const d = drive.current;
    d.hover.strength += (hoverTarget.current - d.hover.strength) * Math.min(1, delta * 4);
    if (startAt.current === null) return;
    const p = Math.min(1, (state.clock.elapsedTime - startAt.current) / DURATION);
    d.open = easeInOutCubic(p);
    d.wind = 0.35 + d.open * 0.4;
    if (p >= 1 && !done.current) {
      done.current = true;
      onOpened();
    }
  });

  return <CurtainPair kind="intro" fabric={FABRICS[0]} drive={drive} />;
}

type Props = { opening: boolean; onReady: () => void; onOpened: () => void };

/** Full-screen closed curtains that draw open once `opening` turns true. */
export default function IntroScene({ opening, onReady, onOpened }: Props) {
  const startAt = useRef<number | null>(null);
  const clock = useRef<THREE.Clock | null>(null);

  useEffect(() => {
    if (opening && startAt.current === null && clock.current) startAt.current = clock.current.elapsedTime;
  }, [opening]);

  return (
    <Canvas
      camera={{ fov: 35, position: [0, 0, 10] }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      onCreated={(s) => {
        s.gl.toneMapping = THREE.ACESFilmicToneMapping;
        s.gl.toneMappingExposure = 1.1;
        clock.current = s.clock;
        requestAnimationFrame(onReady);
      }}
    >
      <hemisphereLight args={[0xdfe6ff, 0x150f1c, 1.1]} />
      <directionalLight color={0xfff0d8} intensity={2.6} position={[-3, 5, 6]} />
      <directionalLight color={0x9fb0ff} intensity={0.8} position={[5, -2, 4]} />
      <Rig startAt={startAt} onOpened={onOpened} />
    </Canvas>
  );
}
