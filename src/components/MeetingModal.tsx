"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import type { AgentDTO } from "@/lib/types";
import { writeAuthHeaders } from "@/lib/writeToken";

type Props = {
  open: boolean;
  agents: AgentDTO[];
  onClose: () => void;
  onDone: () => void;
  onLiveStarted: () => void;
};

export default function MeetingModal({
  open,
  agents,
  onClose,
  onDone,
  onLiveStarted,
}: Props) {
  const [topic, setTopic] = useState("اجتماع حل مشكلة مع المختصين");
  const [mode, setMode] = useState<"executive" | "allhands" | "live">("live");
  const [autoPick, setAutoPick] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  const eligible = useMemo(
    () =>
      agents.filter((a) =>
        ["ACTIVE", "BUSY", "TRAINING"].includes(a.status)
      ),
    [agents]
  );

  if (!open) return null;

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function run() {
    setLoading(true);
    setLog([]);
    try {
      if (mode === "live") {
        const res = await fetch("/api/meeting/live", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...writeAuthHeaders(),
          },
          body: JSON.stringify({
            action: "start",
            topic,
            attendeeIds: autoPick ? [] : selected,
            autoSpecialists: autoPick,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "فشل بدء الاجتماع");
        const n = data.live?.attendeeIds?.length ?? 0;
        setLog([`بدأ الاجتماع المباشر: ${topic}`, `الحضور: ${n} مختص`]);
        onLiveStarted();
        onClose();
      } else {
        const res = await fetch("/api/meeting", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...writeAuthHeaders(),
          },
          body: JSON.stringify({ topic, mode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "فشل الاجتماع");
        const lines = (data.transcript || data.messages || []).map(
          (t: { name?: string; agentName?: string; text?: string; content?: string }) =>
            `${t.name || t.agentName || "مشارك"}: ${t.text || t.content || ""}`
        );
        setLog(lines.length ? lines : ["تم بث الاجتماع"]);
        onDone();
      }
    } catch (e) {
      setLog([e instanceof Error ? e.message : "خطأ"]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="panel w-full max-w-lg max-h-[90vh] overflow-y-auto p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">بدء اجتماع</h2>
          <button type="button" className="btn-ghost p-2" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="mb-3 block text-sm">
          الموضوع / المشكلة
          <input
            className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="مثال: مراجعة عقد عميل + حملة تسويق"
          />
        </label>
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["live", "مباشر مع مختصين"],
              ["executive", "مجلس تنفيذي"],
              ["allhands", "اجتماع عام"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              className={`rounded-xl px-3 py-1.5 text-sm ${mode === v ? "bg-[var(--accent)] text-white" : "btn-ghost"}`}
              onClick={() => setMode(v)}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "live" && (
          <div className="mb-4 space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoPick}
                onChange={(e) => setAutoPick(e.target.checked)}
              />
              اختيار تلقائي للمختصين حسب الموضوع
            </label>
            {!autoPick && (
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-xl border border-[var(--line)] p-2">
                {eligible.map((a) => (
                  <label
                    key={a.id}
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-white/5"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(a.id)}
                      onChange={() => toggle(a.id)}
                    />
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-[11px] text-[var(--muted)]">{a.role}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-xs text-[var(--muted)]">
              يجتمع المختصون في غرفة الاجتماعات مع دردشة حية. يُحفظ المحضر تلقائياً عند الإنهاء.
            </p>
          </div>
        )}

        <button
          type="button"
          className="btn-primary w-full"
          disabled={loading || (mode === "live" && !autoPick && selected.length === 0)}
          onClick={() => void run()}
        >
          {loading
            ? "جاري التشغيل..."
            : mode === "live"
              ? "بدء الاجتماع المباشر"
              : "بث الاجتماع"}
        </button>
        {log.length > 0 && (
          <div className="mt-4 max-h-48 space-y-2 overflow-y-auto rounded-xl bg-black/20 p-3 text-sm">
            {log.map((l, i) => (
              <div key={i}>{l}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
