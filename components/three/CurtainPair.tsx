"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";
import { SEG_X, SEG_Y, shapeFor, shapePanel, type Hover, type SceneKind } from "@/lib/curtain";
import { createFabricMaterial, paintFabric, weaveTexture } from "./fabricMaterial";

/** What the parent scene feeds the curtains each frame. */
export type CurtainDrive = { open: number; wind: number; hover: Hover };

type Props = { kind: SceneKind; fabric: Fabric; drive: RefObject<CurtainDrive> };

export function CurtainPair({ kind, fabric, drive }: Props) {
  const viewport = useThree((s) => s.viewport);
  const shape = useMemo(() => shapeFor(kind, viewport.width, viewport.height), [kind, viewport.width, viewport.height]);

  const texture = useMemo(() => weaveTexture(), []);
  const material = useMemo(() => createFabricMaterial(texture), [texture]);
  const left = useMemo(() => new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y), []);
  const right = useMemo(() => new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y), []);

  useEffect(() => paintFabric(material, fabric), [material, fabric]);
  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
      left.dispose();
      right.dispose();
    },
    [texture, material, left, right],
  );

  const prev = useRef<number | null>(null);
  const velocity = useRef(0);

  useFrame((state, delta) => {
    const d = drive.current;
    const dt = Math.min(delta, 0.05);
    if (prev.current !== null && dt > 0) {
      velocity.current += ((d.open - prev.current) / dt - velocity.current) * Math.min(1, dt * 8);
    }
    prev.current = d.open;
    const frame = { open: d.open, velocity: velocity.current, time: state.clock.elapsedTime, wind: d.wind, hover: d.hover };
    for (const [geo, side] of [[left, -1], [right, 1]] as const) {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      shapePanel(pos.array as Float32Array, side, shape, frame);
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  });

  return (
    <>
      <mesh geometry={left} material={material} frustumCulled={false} />
      <mesh geometry={right} material={material} frustumCulled={false} />
    </>
  );
}
