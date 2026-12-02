"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AgentDTO } from "@/lib/types";
import { isFemale } from "@/lib/gender";
import {
  agentPhase,
  buildPath,
  deskFor,
  loungeFor,
  MEETING_SEATS,
  RECEPTION,
  type Vec2,
} from "./layout";

type Props = {
  agent: AgentDTO;
  selected: boolean;
  inLiveMeeting: boolean;
  meetingSeatIndex: number;
  onSelect: (id: string) => void;
};

export default function FastEmployee({
  agent,
  selected,
  inLiveMeeting,
  meetingSeatIndex,
  onSelect,
}: Props) {
  const group = useRef<THREE.Group>(null);
  const pathRef = useRef<Vec2[]>([]);
  const idxRef = useRef(0);
  const phaseRef = useRef<string>("desk");
  const posRef = useRef<Vec2>({ ...deskFor(agent.name) });
  const frame = useRef(0);
  const female = isFemale(agent.gender, agent.name);

  const colors = useMemo(() => {
    const body = female ? "#f472b6" : "#60a5fa";
    const hair = female ? "#7c2d12" : "#1e293b";
    const status =
      agent.status === "BUSY"
        ? "#f59e0b"
        : agent.status === "TRAINING"
          ? "#a78bfa"
          : agent.status === "PENDING_APPROVAL"
            ? "#94a3b8"
            : "#22c55e";
    return { body, hair, status };
  }, [agent.status, female]);

  useFrame((_, delta) => {
    frame.current++;
    if (frame.current % 4 !== 0) return;
    const g = group.current;
    if (!g) return;

    const now = performance.now();
    const phase = agentPhase(agent.status, inLiveMeeting, now, agent.id);

    let target: Vec2;
    if (phase === "meeting") {
      target = MEETING_SEATS[meetingSeatIndex % MEETING_SEATS.length];
    } else if (phase === "pending") {
      target = RECEPTION;
    } else if (phase === "break") {
      target = loungeFor(agent.id);
    } else {
      target = deskFor(agent.name);
    }

    if (phase !== phaseRef.current) {
      phaseRef.current = phase;
      pathRef.current = buildPath(posRef.current, target);
      idxRef.current = 0;
    }

    // desk hold: snap and stay
    if (phase === "desk" || phase === "training") {
      posRef.current = { ...target };
      g.position.set(target.x, 0, target.z);
      // subtle typing bob
      g.position.y = Math.sin(now / 220) * 0.02;
      return;
    }

    const path = pathRef.current;
    if (!path.length) {
      pathRef.current = buildPath(posRef.current, target);
      return;
    }
    const wp = path[Math.min(idxRef.current, path.length - 1)];
    const dx = wp.x - posRef.current.x;
    const dz = wp.z - posRef.current.z;
    const dist = Math.hypot(dx, dz);
    const speed = 2.4 * delta * 4; // compensate 4-frame throttle
    if (dist < 0.08) {
      posRef.current = { ...wp };
      if (idxRef.current < path.length - 1) idxRef.current++;
    } else {
      posRef.current = {
        x: posRef.current.x + (dx / dist) * Math.min(speed, dist),
        z: posRef.current.z + (dz / dist) * Math.min(speed, dist),
      };
      g.rotation.y = Math.atan2(dx, dz);
    }
    g.position.set(posRef.current.x, 0, posRef.current.z);
  });

  const start = deskFor(agent.name);

  return (
    <group
      ref={group}
      position={[start.x, 0, start.z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(agent.id);
      }}
    >
      {/* body */}
      <mesh position={[0, 0.55, 0]}>
        <capsuleGeometry args={[0.18, 0.35, 4, 8]} />
        <meshBasicMaterial color={colors.body} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.05, 0]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#fde68a" />
      </mesh>
      {/* hair */}
      <mesh position={[0, female ? 1.14 : 1.16, female ? 0 : -0.02]}>
        <sphereGeometry args={[female ? 0.17 : 0.15, 8, 8]} />
        <meshBasicMaterial color={colors.hair} />
      </mesh>
      {/* status ring */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.36, 16]} />
        <meshBasicMaterial
          color={inLiveMeeting ? "#3b82f6" : selected ? "#fbbf24" : colors.status}
          side={THREE.DoubleSide}
        />
      </mesh>
      {agent.isDepartmentHead && (
        <mesh position={[0, 1.32, 0]}>
          <coneGeometry args={[0.1, 0.14, 4]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}
    </group>
  );
}
