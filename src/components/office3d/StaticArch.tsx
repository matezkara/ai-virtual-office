"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { ROOMS, DESKS } from "./layout";

function boxAt(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ color })
  );
  m.position.set(x, y, z);
  return m;
}

export default function StaticArch() {
  const { walls, desks, floors } = useMemo(() => {
    const wallMeshes: THREE.Object3D[] = [];
    const deskMeshes: THREE.Object3D[] = [];
    const floorMeshes: THREE.Object3D[] = [];

    // outer slab
    floorMeshes.push(boxAt(0, -0.02, 0, 22, 0.04, 22, "#d9e2ec"));

    Object.values(ROOMS).forEach((r) => {
      floorMeshes.push(boxAt(r.x, 0.01, r.z, r.w - 0.15, 0.02, r.d - 0.15, r.color));
      const y = 0.55;
      const t = 0.12;
      wallMeshes.push(boxAt(r.x, y, r.z - r.d / 2, r.w, 1.1, t, "#94a3b8"));
      wallMeshes.push(boxAt(r.x, y, r.z + r.d / 2, r.w, 1.1, t, "#94a3b8"));
      wallMeshes.push(boxAt(r.x - r.w / 2, y, r.z, t, 1.1, r.d, "#94a3b8"));
      wallMeshes.push(boxAt(r.x + r.w / 2, y, r.z, t, 1.1, r.d, "#94a3b8"));
    });

    // corridor
    floorMeshes.push(boxAt(0, 0.015, 0.5, 2.4, 0.02, 18, "#cbd5e1"));

    Object.values(DESKS).forEach((p) => {
      deskMeshes.push(boxAt(p.x, 0.35, p.z, 1.1, 0.08, 0.7, "#8b7355"));
      deskMeshes.push(boxAt(p.x - 0.4, 0.18, p.z - 0.25, 0.08, 0.36, 0.08, "#6b5344"));
      deskMeshes.push(boxAt(p.x + 0.4, 0.18, p.z - 0.25, 0.08, 0.36, 0.08, "#6b5344"));
      deskMeshes.push(boxAt(p.x - 0.4, 0.18, p.z + 0.25, 0.08, 0.36, 0.08, "#6b5344"));
      deskMeshes.push(boxAt(p.x + 0.4, 0.18, p.z + 0.25, 0.08, 0.36, 0.08, "#6b5344"));
      // monitor
      deskMeshes.push(boxAt(p.x, 0.55, p.z - 0.2, 0.55, 0.35, 0.04, "#1e293b"));
    });

    // meeting table
    deskMeshes.push(boxAt(3.5, 0.38, 8.2, 2.4, 0.1, 1.4, "#475569"));

    return { walls: wallMeshes, desks: deskMeshes, floors: floorMeshes };
  }, []);

  return (
    <group>
      {floors.map((m, i) => (
        <primitive key={`f${i}`} object={m} />
      ))}
      {walls.map((m, i) => (
        <primitive key={`w${i}`} object={m} />
      ))}
      {desks.map((m, i) => (
        <primitive key={`d${i}`} object={m} />
      ))}
    </group>
  );
}
