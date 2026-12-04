"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, MicOff, Send, Volume2, X } from "lucide-react";
import type { AgentDTO, MessageDTO } from "@/lib/types";
import { speakArabic } from "@/lib/gender";
import { levelLabel } from "@/lib/schedule";
import { loadLocalChat, mergeChat, saveLocalChat } from "@/lib/chatStore";

type Props = {
  agent: AgentDTO | null;
  onClose: () => void;
  onTaskDone?: () => void;
};

function systemNote(agentId: string, content: string): MessageDTO {
  return {
    id: `sys-${Date.now()}`,
    agentId,
    sender: "SYSTEM",
    content,
    createdAt: new Date().toISOString(),
  };
}

export default function EmployeeDrawer({ agent, onClose, onTaskDone }: Props) {
  const [tab, setTab] = useState<"chat" | "profile">("chat");
  const [messages, setMessages] = useState<MessageDTO[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [taskBusy, setTaskBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [tts, setTts] = useState(true);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const recRef = useRef<SpeechRecognition | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function runQuickTask() {
    if (!agent || taskBusy || agent.status === "PENDING_APPROVAL") return;
    setTaskBusy(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_and_run",
          title: `مهمة سريعة — ${agent.name}`,
          description: `بصفتك ${agent.role}، أنجز مخرجاً عملياً قصيراً لليوم وافتحه للمراجعة.`,
          assignedToId: agent.id,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          systemNote(
            agent.id,
            typeof data?.error === "string" ? data.error : "فشل تنفيذ المهمة"
          ),
        ]);
        return;
      }
      if (typeof data?.deliverable === "string") {
        setMessages((m) => [
          ...m,
          {
            id: `task-${Date.now()}`,
            agentId: agent.id,
            sender: "AGENT",
            content: `مخرجات المهمة:\n${data.deliverable}`,
            createdAt: new Date().toISOString(),
          },
        ]);
        setTab("chat");
      }
      onTaskDone?.();
    } catch {
      setMessages((m) => [
        ...m,
        systemNote(agent.id, "تعذر تنفيذ المهمة — أعد المحاولة"),
      ]);
    } finally {
      setTaskBusy(false);
    }
  }

  const agentId = agent?.id ?? null;

  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;
    setTab("chat");
    // Show locally saved thread immediately so the sidebar never looks empty
    const local = loadLocalChat(agentId);
    setMessages(local);

    fetch(`/api/agents/${agentId}/chat`)
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (cancelled) return;
        if (!r.ok) {
          // Keep local history; only append an error if we had nothing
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
        saveLocalChat(agentId, merged);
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
    };
  }, [agentId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!agentId || messages.length === 0) return;
    saveLocalChat(agentId, messages);
  }, [agentId, messages]);

  async function send(text: string) {
    if (!agent || !text.trim() || loading) return;
    setLoading(true);
    const content = text.trim();
    setInput("");
    setMessages((m) => [
      ...m,
      {
        id: `tmp-${Date.now()}`,
        agentId: agent.id,
        sender: "CEO",
        content,
        createdAt: new Date().toISOString(),
      },
    ]);
    try {
      const res = await fetch(`/api/agents/${agent.id}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => null);
      if (data?.content && typeof data.content === "string") {
        const agentReply: MessageDTO = {
          id: data.id || `tmp-r-${Date.now()}`,
          agentId: agent.id,
          sender: "AGENT",
          content: data.content,
          createdAt: data.createdAt || new Date().toISOString(),
        };
        setMessages((m) => {
          const next = mergeChat(m, [agentReply]);
          saveLocalChat(agent.id, next);
          return next;
        });
        if (tts) speakArabic(data.content, agent.gender, agent.name);
        // Merge server history — never replace with empty (ephemeral DB)
        void fetch(`/api/agents/${agent.id}/chat`)
          .then((r) => r.json())
          .then((d) => {
            if (!Array.isArray(d)) return;
            setMessages((m) => {
              const next = mergeChat(m, d);
              saveLocalChat(agent.id, next);
              return next;
            });
          })
          .catch(() => {});
        return;
      }
      const err =
        typeof data?.error === "string"
          ? data.error
          : res.ok
            ? "لم يصل رد من الموظف — أعد المحاولة"
            : `فشل الإرسال (${res.status})`;
      setMessages((m) => [...m, systemNote(agent.id, err)]);
    } catch {
      setMessages((m) => [
        ...m,
        systemNote(agent.id, "تعذر الاتصال بالخادم — تحقق من الشبكة وأعد المحاولة"),
      ]);
    } finally {
      setLoading(false);
    }
  }

  function toggleMic() {
    const SR =
      typeof window !== "undefined"
        ? (window as unknown as { SpeechRecognition?: typeof SpeechRecognition; webkitSpeechRecognition?: typeof SpeechRecognition })
            .SpeechRecognition ||
          (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition
        : undefined;
    if (!SR) return;
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new SR();
    rec.lang = "ar-SA";
    rec.interimResults = false;
    rec.onresult = (e: SpeechRecognitionEvent) => {
      const t = e.results[0][0].transcript;
      setInput(t);
      void send(t);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!agent || !mounted) return null;

  // Portal keeps the drawer off the office layout tree so page refresh/poll cannot remount it.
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
        onClick={onClose}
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
        </div>
        <button type="button" className="btn-ghost p-2" onClick={onClose} aria-label="إغلاق">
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
          <div className="border-b border-[var(--line)] px-3 py-2">
            <button
              type="button"
              className="btn-primary w-full text-xs"
              disabled={taskBusy || agent.status === "PENDING_APPROVAL" || loading}
              onClick={() => void runQuickTask()}
            >
              {taskBusy ? "جاري التنفيذ…" : "كلّف ونفّذ مهمة الآن"}
            </button>
          </div>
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
              onClick={() => setTts((v) => !v)}
              title="قراءة الردود"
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
                // Keep the chat field in view when the mobile keyboard opens
                e.currentTarget.scrollIntoView({ block: "nearest", behavior: "smooth" });
              }}
              placeholder="اكتب رسالة..."
              disabled={loading}
              autoComplete="off"
              enterKeyHint="send"
            />
            <button type="button" className="btn-primary p-2" onClick={() => void send(input)} disabled={loading}>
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
