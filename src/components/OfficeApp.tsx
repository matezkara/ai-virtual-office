"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  LayoutDashboard,
  Loader2,
  Megaphone,
  RefreshCw,
  Users,
  Workflow,
} from "lucide-react";
import type { AgentDTO, OfficeState } from "@/lib/types";
import AppErrorBoundary from "./AppErrorBoundary";
import FloorPlan from "./FloorPlan";
import EmployeeDrawer from "./EmployeeDrawer";
import HireModal from "./HireModal";
import MeetingModal from "./MeetingModal";
import LiveMeetingPanel from "./LiveMeetingPanel";

const Office3DView = dynamic(() => import("./office3d/Office3DView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center rounded-2xl border border-[var(--line)] bg-[#e8eef5] text-slate-600">
      جاري تحميل المحاكي...
    </div>
  ),
});

export default function OfficeApp() {
  const [tab, setTab] = useState<"panel" | "sim">("panel");
  const [office, setOffice] = useState<OfficeState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hireOpen, setHireOpen] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [livePanelOpen, setLivePanelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15_000);
    try {
      const res = await fetch("/api/office", {
        cache: "no-store",
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      const valid =
        res.ok &&
        data &&
        Array.isArray(data.agents) &&
        Array.isArray(data.departments) &&
        Array.isArray(data.tasks) &&
        data.kpi &&
        typeof data.kpi === "object";
      if (!valid) {
        setOffice((prev) => {
          if (prev) return prev;
          setLoadError(
            typeof data?.error === "string"
              ? data.error
              : res.status === 401
                ? "يلزم تسجيل الدخول لعرض المكتب"
                : res.status === 503
                  ? "قاعدة البيانات غير جاهزة — أعد المحاولة"
                  : "تعذر تحميل بيانات المكتب"
          );
          return null;
        });
        return;
      }
      setLoadError(null);
      setOffice(data as OfficeState);
      if (data.liveMeeting?.active) setLivePanelOpen(true);
    } catch (e) {
      setOffice((prev) => {
        if (prev) return prev;
        setLoadError(
          e instanceof DOMException && e.name === "AbortError"
            ? "انتهت مهلة التحميل — أعد المحاولة"
            : "تعذر الاتصال بالخادم"
        );
        return null;
      });
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), 8000);
    return () => clearInterval(t);
  }, [refresh]);

  const selected = useMemo(
    () => office?.agents.find((a) => a.id === selectedId) || null,
    [office, selectedId]
  );

  const awaiting = office?.tasks.filter((t) => t.status === "AWAITING_CEO_APPROVAL") || [];
  const pendingHires = office?.agents.filter((a) => a.status === "PENDING_APPROVAL") || [];

  async function approveHire(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/agents/${id}/approve`, { method: "POST" });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function decideTask(id: string, approve: boolean) {
    setBusy(true);
    try {
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: approve ? "approve" : "reject",
          taskId: id,
          approvalNote: approve ? "موافقة CEO" : "مرفوض من CEO",
        }),
      });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function runPipeline() {
    setBusy(true);
    try {
      await fetch("/api/workflows/pipeline", { method: "POST" });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  if (loading && !office) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-[var(--muted)]">
        <Loader2 className="h-5 w-5 animate-spin" />
        جاري تحميل المكتب...
      </div>
    );
  }

  if (!office) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-[var(--muted)]">{loadError || "تعذر تحميل المكتب"}</p>
        <button type="button" className="btn-primary" onClick={() => void refresh()}>
          <RefreshCw className="h-4 w-4" /> إعادة المحاولة
        </button>
      </div>
    );
  }

  const kpi = office.kpi;

  return (
    <div className="mx-auto flex min-h-screen max-w-[1600px] flex-col gap-3 p-3 md:p-4">
      <header className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div>
          <h1 className="text-xl font-black tracking-tight md:text-2xl">المكتب الافتراضي الذكي</h1>
          <p className="text-xs text-[var(--muted)]">لوحة تنفيذية عربية · محاكاة ثلاثية الأبعاد</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => void refresh()}>
            <RefreshCw className="h-4 w-4" /> تحديث
          </button>
          <button type="button" className="btn-ghost" onClick={() => setHireOpen(true)}>
            <Users className="h-4 w-4" /> تعيين
          </button>
          <button type="button" className="btn-ghost" onClick={() => setMeetingOpen(true)}>
            <Megaphone className="h-4 w-4" /> اجتماع
          </button>
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void runPipeline()}>
            <Workflow className="h-4 w-4" /> تشغيل دورة عمل متكاملة
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        {[
          ["نشطون", kpi.active],
          ["مشغولون", kpi.busy],
          ["مهام", kpi.tasksOpen],
          ["بانتظار CEO", kpi.awaitingCeo],
          ["تعيينات", kpi.pending],
          ["رؤساء", kpi.heads],
          ["KPI إنجاز", `${kpi.completionRate}%`],
        ].map(([label, val]) => (
          <div key={label as string} className="panel px-3 py-2">
            <div className="text-[11px] text-[var(--muted)]">{label}</div>
            <div className="text-xl font-bold">{val}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className={`btn ${tab === "panel" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setTab("panel")}
        >
          <LayoutDashboard className="h-4 w-4" /> لوحة التحكم
        </button>
        <button
          type="button"
          className={`btn ${tab === "sim" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setTab("sim")}
        >
          <Briefcase className="h-4 w-4" /> محاكي المكتب
        </button>
        {office.liveMeeting?.active && (
          <button type="button" className="btn bg-blue-600 text-white" onClick={() => setLivePanelOpen(true)}>
            اجتماع مباشر مفتوح
          </button>
        )}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[1fr_320px]">
        <section className="panel min-h-[480px] overflow-hidden p-2">
          {tab === "panel" ? (
            <FloorPlan
              departments={office.departments}
              agents={office.agents}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          ) : (
            <AppErrorBoundary>
              <Office3DView
                agents={office.agents}
                selectedId={selectedId}
                liveAttendeeIds={office.liveMeeting?.attendeeIds || []}
                liveActive={!!office.liveMeeting?.active}
                onSelect={setSelectedId}
              />
            </AppErrorBoundary>
          )}
        </section>

        <aside className="flex flex-col gap-3">
          <div className="panel p-3">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold">
              <CheckCircle2 className="h-4 w-4 text-amber-300" /> صندوق موافقات المدير
            </h2>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {awaiting.length === 0 && pendingHires.length === 0 && (
                <p className="text-xs text-[var(--muted)]">لا توجد موافقات معلّقة</p>
              )}
              {pendingHires.map((a) => (
                <div key={a.id} className="rounded-xl border border-[var(--line)] p-2 text-sm">
                  <div className="font-semibold">تعيين: {a.name}</div>
                  <div className="text-xs text-[var(--muted)]">{a.role}</div>
                  <button
                    type="button"
                    className="btn-primary mt-2 w-full text-xs"
                    disabled={busy}
                    onClick={() => void approveHire(a.id)}
                  >
                    اعتماد وبدء التدريب
                  </button>
                </div>
              ))}
              {awaiting.map((t) => (
                <div key={t.id} className="rounded-xl border border-[var(--line)] p-2 text-sm">
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-xs text-[var(--muted)]">{t.description}</div>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      className="btn-primary flex-1 text-xs"
                      disabled={busy}
                      onClick={() => void decideTask(t.id, true)}
                    >
                      موافقة
                    </button>
                    <button
                      type="button"
                      className="btn-ghost flex-1 text-xs"
                      disabled={busy}
                      onClick={() => void decideTask(t.id, false)}
                    >
                      رفض
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel flex-1 overflow-hidden p-3">
            <h2 className="mb-2 text-sm font-bold">الموظفون</h2>
            <div className="max-h-[360px] space-y-1 overflow-y-auto">
              {office.agents.map((a: AgentDTO) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-right text-sm hover:bg-white/5 ${
                    selectedId === a.id ? "bg-white/10" : ""
                  }`}
                >
                  <span>
                    <span className="font-semibold">{a.name}</span>
                    <span className="mr-2 text-[11px] text-[var(--muted)]">{a.role}</span>
                  </span>
                  <span className="text-[10px] text-[var(--muted)]">{a.status}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {!livePanelOpen && <EmployeeDrawer agent={selected} onClose={() => setSelectedId(null)} />}

      {livePanelOpen && office.liveMeeting?.active && (
        <LiveMeetingPanel
          live={office.liveMeeting}
          onClose={() => setLivePanelOpen(false)}
          onRefresh={() => void refresh()}
        />
      )}

      <HireModal
        open={hireOpen}
        departments={office.departments}
        onClose={() => setHireOpen(false)}
        onHired={() => void refresh()}
      />
      <MeetingModal
        open={meetingOpen}
        onClose={() => setMeetingOpen(false)}
        onDone={() => void refresh()}
        onLiveStarted={() => {
          setLivePanelOpen(true);
          setTab("sim");
          void refresh();
        }}
      />
    </div>
  );
}
