"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  GitBranch,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Play,
  RefreshCw,
  Settings,
  Shield,
  Users,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import type { AgentDTO, OfficeRole, OfficeState, TaskDTO } from "@/lib/types";
import {
  canDo,
  getPanelRole,
  setPanelRole,
  ROLE_LABELS,
} from "@/lib/permissions";
import {
  agentStatusAr,
  currentTaskFor,
  openTasksSorted,
  taskStatusAr,
  workloadLabel,
} from "@/lib/staffView";
import AppErrorBoundary from "./AppErrorBoundary";
import FloorPlan from "./FloorPlan";
import EmployeeDrawer from "./EmployeeDrawer";
import HireModal from "./HireModal";
import MeetingModal from "./MeetingModal";
import LiveMeetingPanel from "./LiveMeetingPanel";
import Office2DView from "./office2d/Office2DView";
import OrgChart from "./OrgChart";
import ReceptionQueue from "./ReceptionQueue";
import TaskProgressBar, {
  DEFAULT_TASK_ETA_SEC,
  finishTaskProgress,
  makeTaskProgress,
  type TaskProgressState,
} from "./TaskProgress";

type Tab = "panel" | "sim" | "org" | "reception";

export default function OfficeApp() {
  const [tab, setTab] = useState<Tab>("sim");
  const [office, setOffice] = useState<OfficeState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hireOpen, setHireOpen] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [livePanelOpen, setLivePanelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [workNote, setWorkNote] = useState<string | null>(null);
  const [taskProgress, setTaskProgress] = useState<TaskProgressState | null>(null);
  const [panelRole, setPanelRoleState] = useState<OfficeRole>("admin");
  const [authMode, setAuthMode] = useState<"password" | "cursor" | null>(null);

  useEffect(() => {
    setPanelRoleState(getPanelRole());
  }, []);

  useEffect(() => {
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authMode === "password" || d?.authMode === "cursor") {
          setAuthMode(d.authMode);
        }
      })
      .catch(() => undefined);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.href = "/login";
  }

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
      // Do not auto-open the live panel on poll — that unmounts the employee drawer mid-chat.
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

  // Pause office polling while chatting — refresh was dropping the drawer mid-type
  // when agent ids/instances churned.
  useEffect(() => {
    void refresh();
    if (selectedId) return;
    const t = setInterval(() => void refresh(), 8000);
    return () => clearInterval(t);
  }, [refresh, selectedId]);

  // Pin the open employee so a refresh cannot unmount the drawer while typing.
  const [pinnedAgent, setPinnedAgent] = useState<AgentDTO | null>(null);

  useEffect(() => {
    if (!selectedId) {
      setPinnedAgent(null);
      return;
    }
    setPinnedAgent((prev) => {
      const fresh =
        office?.agents.find((a) => a.id === selectedId) ||
        office?.agents.find((a) => a.name === prev?.name) ||
        prev;
      if (!fresh) return prev;
      if (fresh.id !== selectedId) {
        queueMicrotask(() => setSelectedId(fresh.id));
      }
      return fresh;
    });
  }, [office, selectedId]);

  const selected = pinnedAgent;

  const awaiting = office?.tasks.filter((t) => t.status === "AWAITING_CEO_APPROVAL") || [];
  const pendingHires = office?.agents.filter((a) => a.status === "PENDING_APPROVAL") || [];
  const recentDone = useMemo(() => {
    if (!office) return [] as TaskDTO[];
    return office.tasks
      .filter((t) => t.deliverable && (t.status === "COMPLETED" || t.status === "AWAITING_CEO_APPROVAL"))
      .slice(0, 8);
  }, [office]);
  const stuckOpen = useMemo(() => {
    if (!office) return 0;
    return office.tasks.filter(
      (t) =>
        (t.status === "PENDING" || t.status === "IN_PROGRESS") &&
        t.assignedToId &&
        !t.deliverable
    ).length;
  }, [office]);
  const openTasks = useMemo(
    () => (office ? openTasksSorted(office.tasks) : []),
    [office]
  );
  const busyCount = office?.agents.filter((a) => a.status === "BUSY").length ?? 0;
  const idleCount =
    office?.agents.filter((a) => a.status === "ACTIVE").length ?? 0;

  const allowHire = canDo(panelRole, "hire");
  const allowApprove = canDo(panelRole, "approve");
  const allowPipeline = canDo(panelRole, "pipeline");
  const allowMeeting = canDo(panelRole, "meeting");
  const allowReception = canDo(panelRole, "reception");

  function changeRole(role: OfficeRole) {
    setPanelRole(role);
    setPanelRoleState(role);
  }

  function selectEmployee(id: string | null) {
    if (!id) {
      setSelectedId(null);
      setPinnedAgent(null);
      return;
    }
    setSelectedId(id);
    setLivePanelOpen(false);
    const a = office?.agents.find((x) => x.id === id) || null;
    if (a) setPinnedAgent(a);
  }

  async function mutate(label: string, run: () => Promise<Response>) {
    setBusy(true);
    setActionError(null);
    try {
      const res = await run();
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError(
          typeof data?.error === "string" ? data.error : `فشل: ${label}`
        );
        return null;
      }
      await refresh();
      return data;
    } finally {
      setBusy(false);
    }
  }

  async function approveHire(id: string) {
    if (!allowApprove) {
      setActionError("صلاحيتك لا تسمح باعتماد التعيين");
      return;
    }
    await mutate("اعتماد التعيين", () =>
      fetch(`/api/agents/${id}/approve`, {
        method: "POST",
      })
    );
  }

  async function decideTask(id: string, approve: boolean) {
    if (!allowApprove) {
      setActionError("صلاحيتك لا تسمح بالموافقة");
      return;
    }
    await mutate(approve ? "موافقة" : "رفض", () =>
      fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: approve ? "approve" : "reject",
          taskId: id,
          approvalNote: approve ? "موافقة CEO" : "مرفوض من CEO",
        }),
      })
    );
  }

  async function runPipeline() {
    if (!allowPipeline) {
      setActionError("صلاحيتك لا تسمح بتشغيل دورة العمل");
      return;
    }
    setWorkNote("جاري تنفيذ المهام على الموظفين… قد يستغرق أقل من دقيقة");
    const data = await mutate("دورة العمل", () =>
      fetch("/api/workflows/pipeline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "إطلاق حملة المكتب الافتراضي" }),
      })
    );
    if (data?.note) setWorkNote(String(data.note));
    else if (data) setWorkNote("اكتملت دورة العمل — راجع المخرجات أدناه والمحاكي");
  }

  async function runStuck() {
    if (!allowPipeline) return;
    setWorkNote("جاري إنهاء المهام المعلّقة…");
    const data = await mutate("تنفيذ معلّق", () =>
      fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run_open", limit: 3 }),
      })
    );
    if (data && typeof data.count === "number") {
      setWorkNote(
        data.count > 0
          ? `أُنجزت ${data.count} مهمة معلّقة بمخرجات ظاهرة في القائمة`
          : "لا توجد مهام معلّقة للتنفيذ"
      );
    }
  }

  async function assignSelected(brief: string) {
    if (!selected || !allowPipeline) return;
    if (selected.status === "PENDING_APPROVAL") {
      setActionError("اعتمد الموظف أولاً قبل تكليفه");
      return;
    }
    setBusy(true);
    setActionError(null);
    const progress = makeTaskProgress(DEFAULT_TASK_ETA_SEC);
    setTaskProgress(progress);
    const etaAt = new Date(Date.now() + DEFAULT_TASK_ETA_SEC * 1000).toLocaleTimeString("ar");
    setWorkNote(
      `تنفيذ على ${selected.name} · تقدّم ظاهر · متوقع الإنهاء ≈ ${DEFAULT_TASK_ETA_SEC}ث (${etaAt})`
    );
    try {
      const createRes = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: brief.slice(0, 80) || `مهمة لـ ${selected.name}`,
          description: brief || "نفّذ مهمة عمل مختصرة وقدّم مخرجاً واضحاً.",
          assignedToId: selected.id,
          run: false,
          status: "IN_PROGRESS",
        }),
      });
      const created = await createRes.json().catch(() => null);
      if (!createRes.ok || !created?.id) {
        setActionError(
          typeof created?.error === "string" ? created.error : "فشل إنشاء المهمة"
        );
        return;
      }
      const ac = new AbortController();
      const kill = window.setTimeout(() => ac.abort(), 55_000);
      let data: Record<string, unknown> | null = null;
      let res: Response | null = null;
      try {
        res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "run", taskId: created.id }),
          signal: ac.signal,
        });
        data = await res.json().catch(() => null);
      } finally {
        clearTimeout(kill);
      }
      if (!res?.ok) {
        setActionError(
          typeof data?.error === "string"
            ? String(data.error)
            : res?.status === 502 || res?.status === 504
              ? "فشل التنفيذ (502) — مهلة الخادم. أعد المحاولة."
              : "فشل التنفيذ"
        );
        return;
      }
      await refresh();
      if (data?.deliverable) {
        setWorkNote(
          `${selected.name} أنجز (100%): ${String(data.deliverable).slice(0, 180)}…`
        );
      } else {
        setWorkNote(`${selected.name} أنهى المهمة`);
      }
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      setActionError(
        aborted ? "انتهت مهلة التنفيذ — أعد المحاولة" : "تعذر تنفيذ المهمة"
      );
    } finally {
      setTaskProgress((p) => finishTaskProgress(p));
      window.setTimeout(() => setTaskProgress(null), 1600);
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
  const immersive = tab === "sim";
  const selectedActiveTask =
    selected &&
    office.tasks.find(
      (t) =>
        t.assignedToId === selected.id &&
        (t.status === "IN_PROGRESS" ||
          (Boolean(t.startedAt) &&
            t.progressPercent > 0 &&
            t.progressPercent < 100))
    );

  return (
    <div
      className={`mx-auto flex min-h-screen max-w-[1600px] flex-col gap-3 p-3 md:p-4 ${
        immersive ? "gap-2" : ""
      }`}
    >
      <header
        className={`panel flex flex-wrap items-center justify-between gap-3 px-4 ${
          immersive ? "py-2.5" : "py-3"
        }`}
      >
        <div>
          <h1
            className={`brand-title font-black ${
              immersive ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"
            }`}
          >
            المكتب الافتراضي الذكي
          </h1>
          {!immersive && (
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              مخطط معماري حي · زجاج وخشب · نفّذ المهام وشاهد الموظفين يتحركون
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <Shield className="h-3.5 w-3.5" />
            <select
              className="rounded-lg border border-[var(--line)] bg-black/20 px-2 py-1.5 text-sm"
              value={panelRole}
              onChange={(e) => changeRole(e.target.value as OfficeRole)}
              aria-label="صلاحية اللوحة"
            >
              {(Object.keys(ROLE_LABELS) as OfficeRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn-ghost" onClick={() => void refresh()}>
            <RefreshCw className="h-4 w-4" /> تحديث
          </button>
          <Link href="/settings" className="btn-ghost">
            <Settings className="h-4 w-4" /> إعدادات
          </Link>
          {authMode === "password" && (
            <button type="button" className="btn-ghost" onClick={() => void logout()}>
              <LogOut className="h-4 w-4" /> خروج
            </button>
          )}
          {allowHire && (
            <button type="button" className="btn-ghost" onClick={() => setHireOpen(true)}>
              <Users className="h-4 w-4" /> تعيين
            </button>
          )}
          {allowMeeting && (
            <button type="button" className="btn-ghost" onClick={() => setMeetingOpen(true)}>
              <Megaphone className="h-4 w-4" /> اجتماع
            </button>
          )}
          {allowPipeline && stuckOpen > 0 && (
            <button
              type="button"
              className="btn-ghost"
              disabled={busy}
              onClick={() => void runStuck()}
            >
              <Play className="h-4 w-4" /> نفّذ المعلّق ({stuckOpen})
            </button>
          )}
          {allowPipeline && (
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => void runPipeline()}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Workflow className="h-4 w-4" />}
              تشغيل دورة عمل متكاملة
            </button>
          )}
        </div>
      </header>

      {!immersive && (
        <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 px-3 py-2 text-xs text-teal-50/95">
          لا حاجة لأي رمز أو سر إضافي للردود أو التنفيذ — اضغط «تشغيل دورة عمل متكاملة» أو اختر موظفاً وكلّفه.
          تليجرام اختياري لاحقاً.
        </div>
      )}

      {(actionError || workNote) && (
        <p className="rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2 text-xs text-amber-200/90">
          {actionError || workNote}
        </p>
      )}

      {/* KPI cards only outside simulator — immersion first on sim */}
      {!immersive && (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-8">
          {[
            ["نشطون", kpi.active],
            ["مشغولون", kpi.busy],
            ["مهام", kpi.tasksOpen],
            ["بانتظار CEO", kpi.awaitingCeo],
            ["تعيينات", kpi.pending],
            ["رؤساء", kpi.heads],
            ["استقبال", kpi.receptionOpen ?? 0],
            ["KPI إنجاز", `${kpi.completionRate}%`],
          ].map(([label, val]) => (
            <div key={label as string} className="panel px-3 py-2">
              <div className="text-[11px] text-[var(--muted)]">{label}</div>
              <div className="text-xl font-bold">{val}</div>
            </div>
          ))}
        </div>
      )}

      {immersive && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
          <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-emerald-200">
            {idleCount} متاح
          </span>
          <span className="rounded-lg bg-amber-500/15 px-2 py-1 text-amber-200">
            {busyCount} مشغول
          </span>
          <span className="rounded-lg bg-white/5 px-2 py-1">
            {openTasks.length} مهام جارية
          </span>
          <span className="rounded-lg bg-white/5 px-2 py-1">{kpi.awaitingCeo} بانتظارك</span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["panel", "لوحة التحكم", LayoutDashboard],
            ["sim", "محاكي المكتب", Briefcase],
            ["org", "الهيكل الوظيفي", GitBranch],
            ["reception", "الاستقبال", Inbox],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={`btn ${tab === id ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setTab(id)}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        {office.liveMeeting?.active && (
          <button
            type="button"
            className="btn bg-blue-600 text-white"
            onClick={() => setLivePanelOpen(true)}
          >
            اجتماع مباشر مفتوح
          </button>
        )}
      </div>

      <div
        className={`grid min-h-0 flex-1 gap-3 ${
          immersive ? "lg:grid-cols-[1fr_260px]" : "lg:grid-cols-[1fr_320px]"
        }`}
      >
        <section
          className={`panel overflow-hidden p-1.5 ${
            immersive ? "min-h-[620px] md:min-h-[720px]" : "min-h-[480px] p-2"
          }`}
        >
          {tab === "panel" && (
            <FloorPlan
              departments={office.departments}
              agents={office.agents}
              tasks={office.tasks}
              selectedId={selectedId}
              onSelect={selectEmployee}
            />
          )}
          {tab === "sim" && (
            <AppErrorBoundary>
              <Office2DView
                agents={office.agents}
                tasks={office.tasks}
                selectedId={selectedId}
                liveAttendeeIds={office.liveMeeting?.attendeeIds || []}
                liveActive={!!office.liveMeeting?.active}
                onSelect={selectEmployee}
              />
            </AppErrorBoundary>
          )}
          {tab === "org" && (
            <div className="h-full overflow-y-auto">
              <OrgChart
                nodes={office.orgChart || []}
                onSelect={selectEmployee}
              />
            </div>
          )}
          {tab === "reception" && (
            <ReceptionQueue
              items={office.reception || []}
              canMutate={allowReception}
              onRefresh={() => void refresh()}
              receptionPhone={office.receptionPhone}
              receptionPhoneConfigured={office.receptionPhoneConfigured}
            />
          )}
        </section>

        <aside className={`flex flex-col gap-3 ${immersive ? "max-h-[720px]" : ""}`}>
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
                  {allowApprove && (
                    <button
                      type="button"
                      className="btn-primary mt-2 w-full text-xs"
                      disabled={busy}
                      onClick={() => void approveHire(a.id)}
                    >
                      اعتماد وبدء التدريب
                    </button>
                  )}
                </div>
              ))}
              {awaiting.map((t) => (
                <div key={t.id} className="rounded-xl border border-[var(--line)] p-2 text-sm">
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-xs text-[var(--muted)]">{t.description}</div>
                  {t.deliverable && (
                    <p className="mt-1 whitespace-pre-wrap text-[11px] text-teal-100/90">
                      {t.deliverable.slice(0, 220)}
                      {t.deliverable.length > 220 ? "…" : ""}
                    </p>
                  )}
                  {allowApprove && (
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
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="panel p-3">
            <h2 className="mb-2 text-sm font-bold">المهام الجارية الآن</h2>
            <div className="max-h-56 space-y-2 overflow-y-auto">
              {openTasks.length === 0 && (
                <p className="text-xs text-[var(--muted)]">
                  لا مهام مفتوحة — كلّف موظفاً أو شغّل دورة العمل.
                </p>
              )}
              {openTasks.map((t) => {
                const agent =
                  t.assignedTo ||
                  office.agents.find((a) => a.id === t.assignedToId) ||
                  null;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className="w-full rounded-xl border border-[var(--line)] p-2 text-right text-xs hover:bg-white/5"
                    onClick={() => agent && selectEmployee(agent.id)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">
                        {agent?.name || "غير مكلّف"}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] ${
                          t.status === "IN_PROGRESS"
                            ? "bg-amber-500/20 text-amber-200"
                            : t.status === "AWAITING_CEO_APPROVAL"
                              ? "bg-teal-500/20 text-teal-200"
                              : "bg-white/10 text-[var(--muted)]"
                        }`}
                      >
                        {taskStatusAr(t.status)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[var(--muted)]">{t.title}</div>
                    {(t.progressPercent > 0 || t.progressLabel) && (
                      <div className="mt-1.5">
                        <div className="mb-0.5 flex justify-between text-[10px] text-[var(--muted)]">
                          <span>{t.progressLabel || "تنفيذ"}</span>
                          <span>{Math.round(t.progressPercent)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-teal-400/80"
                            style={{
                              width: `${Math.min(100, Math.max(0, t.progressPercent))}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel p-3">
            <h2 className="mb-2 text-sm font-bold">نتائج العمل الأخيرة</h2>
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {recentDone.length === 0 && (
                <p className="text-xs text-[var(--muted)]">
                  لا مخرجات بعد — شغّل دورة العمل أو كلّف موظفاً من القائمة.
                </p>
              )}
              {recentDone.map((t) => (
                <div key={t.id} className="rounded-xl border border-[var(--line)] p-2 text-xs">
                  <div className="font-semibold text-sm">
                    {t.assignedTo?.name || "—"} · {t.status === "COMPLETED" ? "مكتمل" : "بانتظارك"}
                  </div>
                  <div className="text-[var(--muted)]">{t.title}</div>
                  <p className="mt-1 whitespace-pre-wrap text-teal-100/90">
                    {(t.deliverable || "").slice(0, 260)}
                    {(t.deliverable || "").length > 260 ? "…" : ""}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="panel flex-1 overflow-hidden p-3">
            <h2 className="mb-2 flex items-center justify-between text-sm font-bold">
              <span>الموظفون</span>
              <span className="text-[10px] font-normal text-[var(--muted)]">
                {busyCount} مشغول · {idleCount} متاح
              </span>
            </h2>
            {taskProgress && (
              <div className="mb-2 overflow-hidden rounded-xl border border-teal-500/20">
                <TaskProgressBar
                  progress={taskProgress}
                  agentName={selected?.name}
                />
              </div>
            )}
            {selected && allowPipeline && (
              <button
                type="button"
                className="btn-primary mb-2 w-full text-xs"
                disabled={busy || selected.status === "PENDING_APPROVAL"}
                onClick={() =>
                  void assignSelected(
                    `أعد ملخص عمل مهني قصير كمخرجات لمهمتك كـ${selected.role} اليوم.`
                  )
                }
              >
                <Play className="h-3.5 w-3.5" /> كلّف {selected.name} ونفّذ الآن
              </button>
            )}
            <div className="max-h-[320px] space-y-1 overflow-y-auto">
              {[...office.agents]
                .sort((a, b) => {
                  const wa = currentTaskFor(a.id, office.tasks) ? 0 : 1;
                  const wb = currentTaskFor(b.id, office.tasks) ? 0 : 1;
                  if (wa !== wb) return wa - wb;
                  if (a.status === "BUSY" && b.status !== "BUSY") return -1;
                  if (b.status === "BUSY" && a.status !== "BUSY") return 1;
                  return a.name.localeCompare(b.name, "ar");
                })
                .map((a: AgentDTO) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => selectEmployee(a.id)}
                  className={`flex w-full flex-col gap-0.5 rounded-xl px-2 py-1.5 text-right text-sm hover:bg-white/5 ${
                    selectedId === a.id ? "bg-white/10" : ""
                  }`}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold">{a.name}</span>
                      <span className="mr-2 text-[11px] text-[var(--muted)]">{a.role}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        a.status === "BUSY"
                          ? "bg-amber-500/20 text-amber-200"
                          : a.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-200"
                            : a.status === "TRAINING"
                              ? "bg-violet-500/20 text-violet-200"
                              : "bg-white/10 text-[var(--muted)]"
                      }`}
                    >
                      {agentStatusAr(a.status)}
                    </span>
                  </span>
                  <span className="truncate text-[10px] text-[var(--muted)]">
                    {workloadLabel(a, office.tasks)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Drawer is portaled to document.body — independent of office layout refresh */}
      {selected && (
        <EmployeeDrawer
          agent={selected}
          activeTask={selectedActiveTask || null}
          onClose={() => selectEmployee(null)}
          onTaskDone={() => {
            void refresh();
          }}
        />
      )}

      {!selected && livePanelOpen && office.liveMeeting?.active && (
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
        agents={office.agents}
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
