"use client";

import { useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";
import { applyLight } from "@/lib/light";
import { CurtainPair, type CurtainDrive } from "./CurtainPair";

/** Shared between the DOM controls and the 3D scene without re-rendering React each frame. */
export type WindowControl = {
  target: number; // 0 open .. 1 closed, where the user wants it
  closed: number; // smoothed value actually shown
  dragging: boolean;
  hover: { x: number; y: number; on: boolean };
  /** Viewport size in world units, so pointer positions can be mapped onto the cloth. */
  view: { w: number; h: number };
};

type Props = {
  fabric: Fabric;
  control: RefObject<WindowControl>;
  active: boolean;
  onLight: (daylight: number) => void;
};

const metal = new THREE.MeshStandardMaterial({ color: 0x2c2e36, metalness: 0.85, roughness: 0.35 });

function Rig({ fabric, control, onLight }: Omit<Props, "active">) {
  const drive = useRef<CurtainDrive>({ open: 1, wind: 0.3, hover: { x: 0, y: 0, strength: 0 } });
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const viewport = useThree((s) => s.viewport);
  const top = viewport.height * 0.44 + 0.03;
  const half = viewport.width * 0.49;

  useFrame((_, delta) => {
    const c = control.current;
    const dt = Math.min(delta, 0.05);
    c.view = { w: viewport.width, h: viewport.height };
    c.closed += (c.target - c.closed) * Math.min(1, dt * (c.dragging ? 14 : 3.2));
    const d = drive.current;
    d.open = 1 - c.closed;
    d.hover.x = c.hover.x;
    d.hover.y = c.hover.y;
    d.hover.strength += ((c.hover.on ? 1 : 0) - d.hover.strength) * Math.min(1, dt * 4);
    const dark = applyLight(c.closed, fabric.block);
    onLight(1 - dark);
    const lit = 1 - 0.4 * dark;
    if (hemi.current) hemi.current.intensity = 1.2 * lit;
    if (key.current) key.current.intensity = 2.4 * lit;
    if (fill.current) fill.current.intensity = 0.9 * (1 - c.closed);
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={[0xeef2ff, 0x1a1626, 1.2]} />
      <directionalLight ref={key} color={0xfff0d8} intensity={2.4} position={[-1.5, 4, 7]} />
      <directionalLight ref={fill} color={0xffe3b0} intensity={0.9} position={[0, 0, -6]} />
      <mesh material={metal} position={[0, top, 0.12]} rotation={[0, 0, Math.PI / 2]} scale={[1, viewport.width * 0.98, 1]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 20]} />
      </mesh>
      {[-half, half].map((x) => (
        <mesh key={x} material={metal} position={[x, top, 0.12]}>
          <sphereGeometry args={[0.11, 20, 14]} />
        </mesh>
      ))}
      <CurtainPair kind="window" fabric={fabric} drive={drive} />
    </>
  );
}

export default function WindowScene({ fabric, control, active, onLight }: Props) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      camera={{ fov: 30, position: [0, 0, 12] }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      onCreated={(s) => {
        s.gl.toneMapping = THREE.ACESFilmicToneMapping;
        s.gl.toneMappingExposure = 1.1;
      }}
    >
      <Rig fabric={fabric} control={control} onLight={onLight} />
    </Canvas>
  );
}
