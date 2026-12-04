"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { INTRO_FABRIC } from "@/lib/fabrics";
import { easeInOutCubic } from "@/lib/curtain";
import { CurtainPair, type CurtainDrive } from "./CurtainPair";
import { Studio } from "./Studio";

const DURATION = 2.6;

type RigProps = { startAt: { current: number | null }; onOpened: () => void; onTextured: () => void };

function Rig({ startAt, onOpened, onTextured }: RigProps) {
  const drive = useRef<CurtainDrive>({ open: 0, wind: 0.35, hover: { x: 0, y: 0, strength: 0 }, glow: 0 });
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

  return <CurtainPair kind="intro" fabric={INTRO_FABRIC} drive={drive} onTextured={onTextured} />;
}

type Props = { opening: boolean; onReady: () => void; onOpened: () => void };

/** Full-screen closed curtains that draw open once `opening` turns true. `onReady` fires once the cloth is textured. */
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
        clock.current = s.clock;
      }}
    >
      <Studio intensity={0.55} />
      <hemisphereLight args={[0xfff4e6, 0x1a120c, 0.6]} />
      {/* A warm stage light from high left, a cool rim from the right. */}
      <directionalLight color={0xffe6c8} intensity={3.2} position={[-3, 5, 6]} />
      <directionalLight color={0xc8d4ff} intensity={0.7} position={[5, -2, 4]} />
      <Rig startAt={startAt} onOpened={onOpened} onTextured={() => requestAnimationFrame(() => requestAnimationFrame(onReady))} />
    </Canvas>
  );
}
