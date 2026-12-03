"use client";

import { Component, type ReactNode, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { AgentDTO } from "@/lib/types";
import OfficeScene from "./OfficeScene";
import { ROOMS, DESKS } from "./layout";

type Props = {
  agents: AgentDTO[];
  selectedId: string | null;
  liveAttendeeIds: string[];
  liveActive: boolean;
  onSelect: (id: string) => void;
};

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export default function Office3DView({
  agents,
  selectedId,
  liveAttendeeIds,
  liveActive,
  onSelect,
}: Props) {
  const selected = agents.find((a) => a.id === selectedId);
  const [webglFailed, setWebglFailed] = useState(false);

  return (
    <div className="relative h-full min-h-[420px] w-full overflow-hidden rounded-2xl border border-[var(--line)] bg-[#e8eef5]">
      {liveActive && (
        <div className="absolute inset-x-0 top-0 z-10 bg-blue-600/90 px-3 py-1.5 text-center text-sm font-bold text-white">
          اجتماع مباشر — الموظفون يتجمعون في غرفة الاجتماعات
        </div>
      )}
      {webglFailed ? (
        <div className="flex h-full min-h-[420px] items-center justify-center p-6 text-center text-sm text-slate-600">
          تعذر تشغيل المحاكي ثلاثي الأبعاد في هذا المتصفح. استخدم تبويب لوحة التحكم.
        </div>
      ) : (
      <CanvasErrorBoundary
        fallback={
          <div className="flex h-full min-h-[420px] items-center justify-center p-6 text-center text-sm text-slate-600">
            تعذر تشغيل المحاكي ثلاثي الأبعاد في هذا المتصفح. استخدم تبويب لوحة التحكم.
          </div>
        }
      >
      <Canvas
        dpr={1}
        gl={{ antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }}
        camera={{ position: [0, 18, 14], fov: 42, near: 0.1, far: 120 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#e8eef5");
        }}
        onError={() => setWebglFailed(true)}
      >
        <OfficeScene
          agents={agents}
          selectedId={selectedId}
          liveAttendeeIds={liveAttendeeIds}
          onSelect={onSelect}
        />
      </Canvas>
      </CanvasErrorBoundary>
      )}

      {/* DOM room labels */}
      <div className="pointer-events-none absolute inset-0">
        {Object.entries(ROOMS).map(([code, r]) => (
          <div
            key={code}
            className="absolute text-[10px] font-bold text-slate-700/80"
            style={{
              left: `${50 + r.x * 3.2}%`,
              top: `${42 + r.z * 2.6}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            {r.label}
          </div>
        ))}
      </div>

      {selected && (
        <div className="absolute bottom-3 right-3 rounded-xl bg-slate-900/80 px-3 py-2 text-sm text-white backdrop-blur">
          <div className="font-bold">{selected.name}</div>
          <div className="text-xs text-slate-300">{selected.role}</div>
          <div className="text-[10px] text-slate-400">
            مكتب ≈ ({DESKS[selected.name]?.x ?? 0}, {DESKS[selected.name]?.z ?? 0})
          </div>
        </div>
      )}
    </div>
  );
}
