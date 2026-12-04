"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Fabric } from "@/lib/fabrics";
import { applyFabric, createFabricMaterial, loadFabricMaps } from "./fabricMaterial";
import { Studio } from "./Studio";

// A length of cloth lying in loose folds, seen close up, like a studio product shot.
const W = 10;
const H = 8;
const SX = 220;
const SY = 176;
const TILE = 3.4; // world size of one texture tile: threads read at about the size they do in the photos

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the resting drape: long soft ridges, curved by a gentle domain warp. */
function drape(x: number, y: number) {
  const wx = x + 0.35 * Math.sin(y * 0.7 + 1.2);
  const wy = y + 0.3 * Math.sin(x * 0.6 - 0.4);
  const ridge = (u: number, sharp: number) => Math.pow(1 - Math.abs(Math.sin(u)), sharp);
  return (
    0.72 * ridge(0.62 * wx + 0.36 * wy + 0.3, 1.5) +
    0.5 * ridge(0.48 * wx - 0.56 * wy + 1.9, 1.7) +
    0.24 * Math.sin(1.25 * wx + 0.95 * wy + 0.7) +
    0.08 * Math.sin(2.4 * wx - 1.8 * wy)
  );
}

type Pointer = { x: number; y: number; on: boolean; down: boolean; last: number };

function Cloth({ fabric, pointer }: { fabric: Fabric; pointer: React.RefObject<Pointer> }) {
  const gl = useThree((s) => s.gl);
  const mesh = useRef<THREE.Mesh>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const material = useMemo(() => createFabricMaterial(), []);
  const repeat = useMemo(() => new THREE.Vector2(W / TILE, H / TILE), []);

  const { geo, rest } = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, H, SX, SY);
    const pos = g.attributes.position.array as Float32Array;
    const rest = new Float32Array(pos.length / 3);
    for (let i = 0, k = 0; i < pos.length; i += 3, k++) rest[k] = pos[i + 2] = drape(pos[i], pos[i + 1]);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pos.length), 3));
    g.computeVertexNormals();
    return { geo: g, rest };
  }, []);

  const press = useRef({ x: 0, y: 0, depth: 0, applied: -1 });
  const lampPos = useRef(new THREE.Vector3(1.5, 1, 2.4));

  useEffect(() => {
    let live = true;
    const aniso = gl.capabilities.getMaxAnisotropy();
    if (!material.map) applyFabric(material, fabric, null, repeat, aniso);
    loadFabricMaps(fabric)
      .then((maps) => live && applyFabric(material, fabric, maps, repeat, aniso))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [fabric, material, repeat, gl]);

  useEffect(
    () => () => {
      for (const t of [material.map, material.normalMap, material.roughnessMap]) t?.dispose();
      material.dispose();
      geo.dispose();
    },
    [material, geo],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = pointer.current;
    const t = state.clock.elapsedTime;

    // The lamp follows the pointer like a torch held over the cloth; idles in a slow drift.
    const idle = !p.on || performance.now() / 1000 - p.last > 2.5;
    const tx = idle ? 2.6 * Math.cos(t * 0.35) : p.x;
    const ty = idle ? 1.6 * Math.sin(t * 0.47) : p.y;
    lampPos.current.lerp(new THREE.Vector3(tx, ty, 2.4), Math.min(1, dt * (idle ? 1.5 : 6)));
    lamp.current?.position.copy(lampPos.current);

    // Pressing pushes into the cloth; letting go springs back.
    const pr = press.current;
    if (p.down) {
      pr.x += (p.x - pr.x) * Math.min(1, dt * 12);
      pr.y += (p.y - pr.y) * Math.min(1, dt * 12);
    }
    pr.depth += ((p.down ? 1 : 0) - pr.depth) * Math.min(1, dt * (p.down ? 5 : 3.5));
    if (Math.abs(pr.depth - pr.applied) < 0.0005 && !(p.down && pr.depth > 0.01)) return;
    pr.applied = pr.depth;

    const pos = geo.attributes.position.array as Float32Array;
    const col = geo.attributes.color.array as Float32Array;
    let zmin = Infinity;
    let zmax = -Infinity;
    for (let k = 0; k < rest.length; k++) {
      const dx = pos[k * 3] - pr.x;
      const dy = pos[k * 3 + 1] - pr.y;
      const r2 = dx * dx + dy * dy;
      // A rounded dent with the cloth bunching up a little around it.
      const z = rest[k] - pr.depth * (0.42 * Math.exp(-r2 / 0.45) - 0.07 * Math.exp(-r2 / 2.2));
      pos[k * 3 + 2] = z;
      if (z < zmin) zmin = z;
      if (z > zmax) zmax = z;
    }
    // Occlusion: valleys of the drape (and the dent) sit in their own shade.
    for (let k = 0; k < rest.length; k++) {
      const s = 0.55 + 0.45 * smooth(zmin, zmax, pos[k * 3 + 2]);
      col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = s;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
  });

  const toLocal = (e: ThreeEvent<PointerEvent>) => {
    const v = mesh.current!.worldToLocal(e.point.clone());
    const p = pointer.current;
    p.x = v.x;
    p.y = v.y;
    p.on = true;
    p.last = performance.now() / 1000;
  };

  return (
    <group rotation={[-0.92, 0, 0.12]} position={[0, 0.2, 0]}>
      <pointLight ref={lamp} color={0xfff1dc} intensity={9} distance={0} decay={2} />
      <mesh
        ref={mesh}
        geometry={geo}
        material={material}
        onPointerMove={toLocal}
        onPointerDown={(e) => {
          toLocal(e);
          pointer.current.down = true;
        }}
        onPointerUp={() => (pointer.current.down = false)}
        onPointerOut={() => {
          pointer.current.on = false;
          pointer.current.down = false;
        }}
      />
    </group>
  );
}

export default function SwatchScene({ fabric, active }: { fabric: Fabric; active: boolean }) {
  const pointer = useRef<Pointer>({ x: 0, y: 0, on: false, down: false, last: -10 });
  return (
    <Canvas frameloop={active ? "always" : "never"} camera={{ fov: 32, position: [0, 0, 6.2] }} dpr={[1, 2]} gl={{ antialias: true }}>
      <color attach="background" args={["#0f0d0b"]} />
      <Studio intensity={0.35} />
      <hemisphereLight args={[0xfff4e6, 0x0d0a08, 0.35]} />
      <directionalLight color={0xffe9d2} intensity={1.4} position={[-4, 3, 4]} />
      <Cloth fabric={fabric} pointer={pointer} />
    </Canvas>
  );
}
