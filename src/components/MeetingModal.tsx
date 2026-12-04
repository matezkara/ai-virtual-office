"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { writeAuthHeaders } from "@/lib/writeToken";

type Props = {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  onLiveStarted: () => void;
};

export default function MeetingModal({ open, onClose, onDone, onLiveStarted }: Props) {
  const [topic, setTopic] = useState("تحديث أسبوعي للأداء");
  const [mode, setMode] = useState<"executive" | "allhands" | "live">("executive");
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  if (!open) return null;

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
          body: JSON.stringify({ action: "start", topic }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "فشل بدء الاجتماع");
        const n = data.live?.attendeeIds?.length ?? 0;
        setLog([`بدأ الاجتماع المباشر: ${topic}`, `الحضور: ${n}`]);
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
      <div className="panel w-full max-w-lg p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">غرفة الاجتماعات</h2>
          <button type="button" className="btn-ghost p-2" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="mb-3 block text-sm">
          الموضوع
          <input
            className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </label>
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["executive", "مجلس تنفيذي"],
              ["allhands", "اجتماع عام"],
              ["live", "مباشر"],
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
          <p className="mb-3 text-xs text-[var(--muted)]">
            يجمع الجميع في غرفة الاجتماعات داخل المحاكي مع دردشة جماعية وصوت مباشر.
          </p>
        )}
        <button type="button" className="btn-primary w-full" disabled={loading} onClick={() => void run()}>
          {loading ? "جاري التشغيل..." : mode === "live" ? "بدء الاجتماع المباشر" : "بث الاجتماع"}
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
