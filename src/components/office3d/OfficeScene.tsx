"use client";

import { useMemo } from "react";
import { OrbitControls } from "@react-three/drei";
import type { AgentDTO } from "@/lib/types";
import StaticArch from "./StaticArch";
import FastEmployee from "./FastEmployee";
import { ROOMS } from "./layout";

type Props = {
  agents: AgentDTO[];
  selectedId: string | null;
  liveAttendeeIds: string[];
  onSelect: (id: string) => void;
};

export default function OfficeScene({ agents, selectedId, liveAttendeeIds, onSelect }: Props) {
  const liveSet = useMemo(() => new Set(liveAttendeeIds), [liveAttendeeIds]);
  const seatIndex = useMemo(() => {
    const ids = Array.from(liveSet).sort();
    const map = new Map<string, number>();
    ids.forEach((id, i) => map.set(id, i));
    return map;
  }, [liveSet]);

  return (
    <>
      <color attach="background" args={["#e8eef5"]} />
      <ambientLight intensity={1} />
      <OrbitControls
        makeDefault
        maxPolarAngle={Math.PI / 2.15}
        minDistance={8}
        maxDistance={32}
        target={[0, 0, 1]}
      />
      <StaticArch />
      {agents.map((a) => (
        <FastEmployee
          key={a.id}
          agent={a}
          selected={selectedId === a.id}
          inLiveMeeting={liveSet.has(a.id)}
          meetingSeatIndex={seatIndex.get(a.id) ?? 0}
          onSelect={onSelect}
        />
      ))}
      {/* room label markers as simple poles for orientation */}
      {Object.entries(ROOMS).map(([code, r]) => (
        <mesh key={code} position={[r.x, 1.4, r.z - r.d / 2 + 0.2]}>
          <boxGeometry args={[0.08, 0.8, 0.08]} />
          <meshBasicMaterial color="#64748b" />
        </mesh>
      ))}
    </>
  );
}
