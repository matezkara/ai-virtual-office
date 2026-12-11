"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, MicOff, Phone, PhoneOff, Send, Volume2, X } from "lucide-react";
import type { AgentDTO, MessageDTO, TaskDTO } from "@/lib/types";
import { levelLabel } from "@/lib/schedule";
import { loadLocalChat, mergeChat, saveLocalChat } from "@/lib/chatStore";
import {
  getVoiceProfile,
  speakAsAgent,
  stopSpeaking,
  warmVoices,
} from "@/lib/voice";
import TaskProgressBar, {
  DEFAULT_TASK_ETA_SEC,
  finishTaskProgress,
  makeTaskProgress,
  type TaskProgressState,
} from "./TaskProgress";

type Props = {
  agent: AgentDTO | null;
  /** In-progress task from shared Postgres — restores % / start / ETA on other devices */
  activeTask?: TaskDTO | null;
  onClose: () => void;
  onTaskDone?: () => void;
};

function progressFromTask(task: TaskDTO): TaskProgressState | null {
  if (!task.startedAt) return null;
  const done =
    task.status === "COMPLETED" ||
    task.status === "AWAITING_CEO_APPROVAL" ||
    task.progressPercent >= 100;
  return {
    active: !done && task.status === "IN_PROGRESS",
    percent: Math.max(0, Math.min(100, task.progressPercent || (done ? 100 : 5))),
    label: task.progressLabel || (done ? "اكتملت المهمة" : "جاري التنفيذ…"),
    etaSeconds: task.etaSeconds ?? DEFAULT_TASK_ETA_SEC,
    startedAt: new Date(task.startedAt).getTime(),
  };
}

function systemNote(agentId: string, content: string): MessageDTO {
  return {
    id: `sys-${Date.now()}`,
    agentId,
    sender: "SYSTEM",
    content,
    createdAt: new Date().toISOString(),
  };
}

export default function EmployeeDrawer({
  agent,
  activeTask = null,
  onClose,
  onTaskDone,
}: Props) {
  const [tab, setTab] = useState<"chat" | "profile">("chat");
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [taskBusy, setTaskBusy] = useState(false);
  const [taskProgress, setTaskProgress] = useState<TaskProgressState | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [tts, setTts] = useState(true);
  const [voiceCall, setVoiceCall] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const voiceCallRef = useRef(false);
  const ttsRef = useRef(true);
  const agentRef = useRef(agent);

  voiceCallRef.current = voiceCall;
  ttsRef.current = tts;
  agentRef.current = agent;

  async function runQuickTask() {
    if (!agent || taskBusy || agent.status === "PENDING_APPROVAL") return;
    setTaskBusy(true);
    const progress = makeTaskProgress(DEFAULT_TASK_ETA_SEC);
    setTaskProgress(progress);
    const tick = window.setInterval(() => {
      setTaskProgress((p) => (p && p.active ? { ...p, startedAt: p.startedAt } : p));
    }, 400);
    try {
      // 1) Create task fast so UI can show id/progress even if AI is slow.
      const createRes = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `مهمة سريعة — ${agent.name}`,
          description: `بصفتك ${agent.role}، أنجز مخرجاً عملياً قصيراً لليوم وافتحه للمراجعة.`,
          assignedToId: agent.id,
          run: false,
          status: "IN_PROGRESS",
        }),
      });
      const created = await createRes.json().catch(() => null);
      if (!createRes.ok || !created?.id) {
        setMessages((m) => [
          ...m,
          systemNote(
            agent.id,
            typeof created?.error === "string" ? created.error : "فشل إنشاء المهمة"
          ),
        ]);
        return;
      }
      setMessages((m) => {
        const next = [
          ...m,
          systemNote(
            agent.id,
            `بدء التنفيذ · متوقع ≈ ${DEFAULT_TASK_ETA_SEC} ثانية · ${new Date(
              Date.now() + DEFAULT_TASK_ETA_SEC * 1000
            ).toLocaleTimeString("ar")}`
          ),
        ];
        saveLocalChat(agent.id, next, agent.name);
        return next;
      });

      // 2) Run AI work with client abort so we never hang forever on Live 502.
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

      if (!res || !res.ok) {
        const status = res?.status;
        setMessages((m) => [
          ...m,
          systemNote(
            agent.id,
            typeof data?.error === "string"
              ? String(data.error)
              : status === 502 || status === 504
                ? "انتهت مهلة الخادم (502) أثناء التنفيذ — أعد المحاولة. تقدّم المهمة محفوظ."
                : "فشل تنفيذ المهمة"
          ),
        ]);
        return;
      }
      if (typeof data?.deliverable === "string") {
        setMessages((m) => {
          const next = mergeChat(m, [
            {
              id: `task-${Date.now()}`,
              agentId: agent.id,
              sender: "AGENT" as const,
              content: `مخرجات المهمة (${100}%):\n${data.deliverable}`,
              createdAt: new Date().toISOString(),
            },
          ]);
          saveLocalChat(agent.id, next, agent.name);
          return next;
        });
        setTab("chat");
        if (ttsRef.current) {
          speakAsAgent(String(data.deliverable), {
            agentId: agent.id,
            name: agent.name,
            gender: agent.gender,
            onStart: () => setSpeaking(true),
            onEnd: () => setSpeaking(false),
          });
        }
      }
      onTaskDone?.();
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      setMessages((m) => [
        ...m,
        systemNote(
          agent.id,
          aborted
            ? "انتهت مهلة التنفيذ — أعد المحاولة. الرسالة والتقدّم محفوظان محلياً."
            : "تعذر تنفيذ المهمة — أعد المحاولة"
        ),
      ]);
    } finally {
      clearInterval(tick);
      setTaskProgress((p) => finishTaskProgress(p));
      window.setTimeout(() => setTaskProgress(null), 1600);
      setTaskBusy(false);
    }
  }

  const agentId = agent?.id ?? null;
  const voiceProfile = agent
    ? getVoiceProfile(agent.id, agent.name, agent.gender)
    : null;

  useEffect(() => {
    warmVoices();
  }, []);

  // Restore shared server progress when opening from another device.
  useEffect(() => {
    if (!activeTask || taskBusy) return;
    const fromServer = progressFromTask(activeTask);
    if (fromServer) setTaskProgress(fromServer);
  }, [activeTask, taskBusy]);

  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;
    setTab("chat");
    setMicError(null);
    stopSpeaking();
    setSpeaking(false);
    const name = agentRef.current?.name || null;
    const local = loadLocalChat(agentId, name);
    setMessages(local);
    if (local.length) saveLocalChat(agentId, local, name);

    fetch(`/api/agents/${agentId}/chat`)
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (cancelled) return;
        if (!r.ok) {
          // Keep local history on Live DB churn / 401 flashes.
          if (local.length === 0) {
            const err =
              typeof d?.error === "string"
                ? d.error
                : "تعذر تحميل المحادثة";
            setMessages([systemNote(agentId, err)]);
          }
          return;
        }
        const server = Array.isArray(d) ? d : d?.messages || [];
        const merged = mergeChat(local, server);
        setMessages(merged);
        saveLocalChat(agentId, merged, name);
      })
      .catch(() => {
        if (!cancelled && local.length === 0) {
          setMessages([systemNote(agentId, "تعذر الاتصال بالخادم لتحميل المحادثة")]);
        }
      });
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setAiConfigured(typeof d.aiConfigured === "boolean" ? d.aiConfigured : null);
        }
      })
      .catch(() => {
        if (!cancelled) setAiConfigured(null);
      });
    return () => {
      cancelled = true;
      stopSpeaking();
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
    };
  }, [agentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!agentId || messages.length === 0) return;
    saveLocalChat(agentId, messages, agentRef.current?.name);
  }, [agentId, messages]);

  function speakReply(content: string, current: AgentDTO) {
    if (!ttsRef.current) return;
    speakAsAgent(content, {
      agentId: current.id,
      name: current.name,
      gender: current.gender,
      onStart: () => setSpeaking(true),
      onEnd: () => {
        setSpeaking(false);
        // Hands-free: after the employee finishes talking, listen again
        if (voiceCallRef.current) {
          window.setTimeout(() => startListening(true), 350);
        }
      },
    });
  }

  async function send(text: string) {
    const current = agentRef.current;
    if (!current || !text.trim() || loading) return;
    setLoading(true);
    setMicError(null);
    const content = text.trim().slice(0, 4000);
    setInput("");
    const ceoMsg: MessageDTO = {
      id: `tmp-${Date.now()}`,
      agentId: current.id,
      sender: "CEO",
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages((m) => {
      const next = [...m, ceoMsg];
      // Persist immediately — survive refresh / 502 mid-flight.
      saveLocalChat(current.id, next, current.name);
      return next;
    });

    const ac = new AbortController();
    const kill = window.setTimeout(() => ac.abort(), 40_000);
    try {
      const res = await fetch(`/api/agents/${current.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
        signal: ac.signal,
      });
      const data = await res.json().catch(() => null);
      if (data?.content && typeof data.content === "string") {
        const agentReply: MessageDTO = {
          id: data.id || `tmp-r-${Date.now()}`,
          agentId: current.id,
          sender: "AGENT",
          content: data.content,
          createdAt: data.createdAt || new Date().toISOString(),
        };
        setMessages((m) => {
          const next = mergeChat(m, [agentReply]);
          saveLocalChat(current.id, next, current.name);
          return next;
        });
        speakReply(data.content, current);
        void fetch(`/api/agents/${current.id}/chat`)
          .then((r) => r.json())
          .then((d) => {
            if (!Array.isArray(d)) return;
            setMessages((m) => {
              const next = mergeChat(m, d);
              saveLocalChat(current.id, next, current.name);
              return next;
            });
          })
          .catch(() => {});
        return;
      }
      const err =
        typeof data?.error === "string"
          ? data.error
          : res.status === 502 || res.status === 504
            ? "فشل الإرسال (502) — مهلة الخادم. رسالتك محفوظة محلياً؛ أعد المحاولة."
            : res.ok
              ? "لم يصل رد من الموظف — أعد المحاولة"
              : `فشل الإرسال (${res.status})`;
      setMessages((m) => {
        const next = [...m, systemNote(current.id, err)];
        saveLocalChat(current.id, next, current.name);
        return next;
      });
      if (voiceCallRef.current) {
        window.setTimeout(() => startListening(true), 500);
      }
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      setMessages((m) => {
        const next = [
          ...m,
          systemNote(
            current.id,
            aborted
              ? "انتهت مهلة الإرسال — رسالتك محفوظة. أعد المحاولة."
              : "تعذر الاتصال بالخادم — تحقق من الشبكة وأعد المحاولة"
          ),
        ];
        saveLocalChat(current.id, next, current.name);
        return next;
      });
    } finally {
      clearTimeout(kill);
      setLoading(false);
    }
  }

  function getSpeechRecognition(): typeof SpeechRecognition | undefined {
    if (typeof window === "undefined") return undefined;
    const w = window as unknown as {
      SpeechRecognition?: typeof SpeechRecognition;
      webkitSpeechRecognition?: typeof SpeechRecognition;
    };
    return w.SpeechRecognition || w.webkitSpeechRecognition;
  }

  function startListening(fromHandsFree = false) {
    const SR = getSpeechRecognition();
    if (!SR) {
      setMicError("المتصفح لا يدعم التعرف على الصوت — جرّب Chrome");
      return;
    }
    if (listening && recRef.current) return;
    stopSpeaking();
    setSpeaking(false);
    try {
      const rec = new SR();
      rec.lang = "ar-SA";
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e: SpeechRecognitionEvent) => {
        const t = e.results[0]?.[0]?.transcript?.trim();
        if (t) {
          setInput(t);
          void send(t);
        } else if (voiceCallRef.current) {
          window.setTimeout(() => startListening(true), 400);
        }
      };
      rec.onerror = (ev: Event & { error?: string }) => {
        const code = ev.error || "";
        if (code === "not-allowed") {
          setMicError("اسمح بالوصول للميكروفون من إعدادات المتصفح");
          setVoiceCall(false);
        } else if (code !== "aborted" && code !== "no-speech") {
          setMicError("تعذر سماع الصوت — أعد المحاولة");
        }
        if (code === "no-speech" && voiceCallRef.current && fromHandsFree) {
          window.setTimeout(() => startListening(true), 400);
        }
      };
      rec.onend = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
      setMicError(null);
    } catch {
      setMicError("تعذر تشغيل الميكروفون");
    }
  }

  function stopListening() {
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }

  function toggleMic() {
    if (listening) {
      stopListening();
      return;
    }
    startListening(false);
  }

  function toggleVoiceCall() {
    if (voiceCall) {
      setVoiceCall(false);
      stopListening();
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setVoiceCall(true);
    setTts(true);
    startListening(false);
  }

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!agent || !mounted) return null;

  const callStatus = listening
    ? "يستمع إليك…"
    : speaking
      ? `${agent.name} يتحدث…`
      : loading
        ? "يفكر…"
        : voiceCall
          ? "اضغط الميكروفون أو انتظر الدور"
          : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-stretch sm:justify-start"
      role="dialog"
      aria-modal="true"
      aria-label={`محادثة مع ${agent.name}`}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="إغلاق المحادثة"
        onClick={() => {
          stopListening();
          stopSpeaking();
          onClose();
        }}
      />
      <aside
        className="panel relative z-10 flex h-[min(92dvh,720px)] w-full max-w-md flex-col overflow-hidden rounded-t-2xl shadow-2xl sm:my-3 sm:ml-3 sm:h-auto sm:max-h-[calc(100dvh-1.5rem)] sm:w-[380px] sm:rounded-2xl"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div>
            <div className="text-lg font-bold">{agent.name}</div>
            <div className="text-xs text-[var(--muted)]">
              {agent.role} · {agent.status} · {levelLabel(agent.level)} L{agent.level}
            </div>
            {voiceProfile && (
              <div className="mt-0.5 text-[10px] text-teal-300/90">
                صوت مميز: {voiceProfile.label}
              </div>
            )}
          </div>
          <button
            type="button"
            className="btn-ghost p-2"
            onClick={() => {
              stopListening();
              stopSpeaking();
              onClose();
            }}
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 border-b border-[var(--line)] p-2">
          <button
            type="button"
            className={`flex-1 rounded-lg px-2 py-1.5 text-sm ${tab === "chat" ? "bg-white/10" : ""}`}
            onClick={() => setTab("chat")}
          >
            المحادثة المباشرة
          </button>
          <button
            type="button"
            className={`flex-1 rounded-lg px-2 py-1.5 text-sm ${tab === "profile" ? "bg-white/10" : ""}`}
            onClick={() => setTab("profile")}
          >
            المهام والصلاحيات
          </button>
        </div>

        {tab === "chat" ? (
          <>
            {aiConfigured === false && (
              <div className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                مفتاح AI غير ظاهر على الخادم — الردود التجريبية فقط حتى تُربط أسرار AI_* ويُعاد النشر.
              </div>
            )}
            {taskProgress && (
              <TaskProgressBar progress={taskProgress} agentName={agent.name} />
            )}
            <div className="flex gap-2 border-b border-[var(--line)] px-3 py-2">
              <button
                type="button"
                className="btn-primary flex-1 text-xs"
                disabled={taskBusy || agent.status === "PENDING_APPROVAL" || loading}
                onClick={() => void runQuickTask()}
              >
                {taskBusy ? "جاري التنفيذ…" : "كلّف ونفّذ مهمة الآن"}
              </button>
              <button
                type="button"
                className={`btn-ghost flex items-center gap-1 rounded-xl px-3 text-xs ${
                  voiceCall ? "bg-teal-500/20 text-teal-200" : ""
                }`}
                onClick={toggleVoiceCall}
                title="محادثة صوتية"
              >
                {voiceCall ? (
                  <PhoneOff className="h-3.5 w-3.5" />
                ) : (
                  <Phone className="h-3.5 w-3.5" />
                )}
                {voiceCall ? "إنهاء الصوت" : "تحدث"}
              </button>
            </div>

            {(voiceCall || callStatus || micError) && (
              <div
                className={`border-b border-[var(--line)] px-3 py-3 text-center ${
                  voiceCall ? "bg-teal-500/10" : ""
                }`}
              >
                {voiceCall && (
                  <button
                    type="button"
                    className={`mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full transition ${
                      listening
                        ? "animate-pulse bg-red-500/80 text-white"
                        : speaking
                          ? "bg-teal-600/80 text-white"
                          : "bg-teal-500/30 text-teal-100 hover:bg-teal-500/50"
                    }`}
                    onClick={toggleMic}
                    aria-label={listening ? "إيقاف الاستماع" : "تحدث الآن"}
                  >
                    {listening ? (
                      <MicOff className="h-7 w-7" />
                    ) : (
                      <Mic className="h-7 w-7" />
                    )}
                  </button>
                )}
                {callStatus && (
                  <div className="text-xs text-teal-100/90">{callStatus}</div>
                )}
                {micError && (
                  <div className="mt-1 text-xs text-amber-200">{micError}</div>
                )}
                {voiceCall && !micError && (
                  <div className="mt-1 text-[10px] text-[var(--muted)]">
                    تحدث بالعربية — سيرد {agent.name} بصوته المميز
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                    m.sender === "CEO"
                      ? "mr-auto bg-[var(--accent)]/30"
                      : m.sender === "SYSTEM"
                        ? "mx-auto bg-white/5 text-[var(--muted)]"
                        : "ml-auto bg-white/10"
                  }`}
                >
                  {m.content}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="flex items-center gap-2 border-t border-[var(--line)] p-3">
              <button
                type="button"
                className={`btn-ghost p-2 ${listening ? "text-red-400" : ""}`}
                onClick={toggleMic}
                title="تسجيل صوتي"
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                className={`btn-ghost p-2 ${tts ? "text-teal-300" : ""}`}
                onClick={() => {
                  const next = !tts;
                  setTts(next);
                  if (!next) {
                    stopSpeaking();
                    setSpeaking(false);
                  }
                }}
                title="قراءة الردود بصوت الموظف"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <input
                className="flex-1 rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") void send(input);
                }}
                onFocus={(e) => {
                  e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
                }}
                placeholder={voiceCall ? "أو اكتب هنا…" : "اكتب أو اضغط الميكروفون…"}
                disabled={loading}
                autoComplete="off"
                enterKeyHint="send"
              />
              <button
                type="button"
                className="btn-primary p-2"
                onClick={() => void send(input)}
                disabled={loading}
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            <section>
              <h3 className="mb-1 font-bold">النمو والوردية</h3>
              <p className="text-[var(--muted)]">
                XP {agent.xp} · مستوى {agent.level} ({levelLabel(agent.level)}) · وردية{" "}
                {String(agent.shiftStart).padStart(2, "0")}:00–
                {String(agent.shiftEnd % 24).padStart(2, "0")}:00 · صلاحية {agent.officeRole}
              </p>
            </section>
            <section>
              <h3 className="mb-1 font-bold text-teal-300">الصوت</h3>
              <p className="text-[var(--muted)]">
                {voiceProfile?.label} — لكل موظف نبرة وسرعة مختلفتان حتى يُميَّز صوته عن
                زملائه عند القراءة الصوتية.
              </p>
            </section>
            <section>
              <h3 className="mb-1 font-bold text-[var(--accent-2)]">الشخصية</h3>
              <p className="whitespace-pre-wrap text-[var(--muted)]">{agent.systemPrompt}</p>
            </section>
            <section>
              <h3 className="mb-1 font-bold text-amber-300">الحواجز</h3>
              <p className="text-[var(--muted)]">{agent.guardrails}</p>
            </section>
            <section>
              <h3 className="mb-1 font-bold">المهارات</h3>
              <div className="flex flex-wrap gap-1">
                {agent.skills.map((s) => (
                  <span key={s} className="chip bg-white/10">
                    {s}
                  </span>
                ))}
              </div>
            </section>
            <section>
              <h3 className="mb-1 font-bold">الأدوات</h3>
              <div className="flex flex-wrap gap-1">
                {agent.tools.map((s) => (
                  <span key={s} className="chip bg-white/10">
                    {s}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
