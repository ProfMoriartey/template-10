"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";
import { SEG_X, SEG_Y, shapeFor, shapePanel, type Hover, type SceneKind } from "@/lib/curtain";
import { applyFabric, createFabricMaterial, loadFabricMaps, setRepeat } from "./fabricMaterial";

/** What the parent scene feeds the curtains each frame. */
export type CurtainDrive = {
  open: number;
  wind: number;
  hover: Hover;
  /** Daylight shining through the cloth from behind (0 = none). */
  glow: number;
};

type Props = {
  kind: SceneKind;
  fabric: Fabric;
  drive: RefObject<CurtainDrive>;
  /** Called once the colourway's textures are on the cloth (or failed to load). */
  onTextured?: () => void;
};

function panelGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, SEG_X, SEG_Y);
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array((SEG_X + 1) * (SEG_Y + 1) * 3).fill(1), 3));
  return g;
}

export function CurtainPair({ kind, fabric, drive, onTextured }: Props) {
  const viewport = useThree((s) => s.viewport);
  const gl = useThree((s) => s.gl);
  const shape = useMemo(() => shapeFor(kind, viewport.width, viewport.height), [kind, viewport.width, viewport.height]);
  const repeat = useMemo(() => new THREE.Vector2(shape.span / shape.tile, shape.height / shape.tile), [shape]);

  const material = useMemo(() => createFabricMaterial(), []);
  const left = useMemo(panelGeometry, []);
  const right = useMemo(panelGeometry, []);

  // Colourway: show its average colour at once, then the full textures when they arrive.
  const repeatRef = useRef(repeat);
  repeatRef.current = repeat;
  const textured = useRef(onTextured);
  textured.current = onTextured;
  useEffect(() => {
    let live = true;
    const aniso = gl.capabilities.getMaxAnisotropy();
    if (!material.map) applyFabric(material, fabric, null, repeatRef.current, aniso);
    loadFabricMaps(fabric)
      .then((maps) => live && applyFabric(material, fabric, maps, repeatRef.current, aniso))
      .catch(() => live && applyFabric(material, fabric, null, repeatRef.current, aniso))
      .finally(() => live && textured.current?.());
    return () => {
      live = false;
    };
  }, [fabric, material, gl]);

  useEffect(() => setRepeat(material, repeat), [material, repeat]);

  useEffect(
    () => () => {
      for (const t of [material.map, material.normalMap, material.roughnessMap]) t?.dispose();
      material.dispose();
      left.dispose();
      right.dispose();
    },
    [material, left, right],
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
    material.emissive.setScalar(d.glow);
    const frame = { open: d.open, velocity: velocity.current, time: state.clock.elapsedTime, wind: d.wind, hover: d.hover };
    for (const [geo, side] of [[left, -1], [right, 1]] as const) {
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const col = geo.attributes.color as THREE.BufferAttribute;
      shapePanel(pos.array as Float32Array, col.array as Float32Array, side, shape, frame);
      pos.needsUpdate = true;
      col.needsUpdate = true;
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
