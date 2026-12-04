"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Volume2, X } from "lucide-react";
import type { LiveMeetingState } from "@/lib/types";
import { speakAsAgent, warmVoices } from "@/lib/voice";

type Props = {
  live: LiveMeetingState;
  onClose: () => void;
  onRefresh: () => void;
};

export default function LiveMeetingPanel({ live, onClose, onRefresh }: Props) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [tts, setTts] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    warmVoices();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [live.messages.length]);

  async function speak(text: string) {
    if (!text.trim() || loading) return;
    setLoading(true);
    setInput("");
    try {
      const res = await fetch("/api/meeting/live", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "speak", content: text.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        console.error("live speak", data?.error || res.status);
        return;
      }
      const msgs = data?.live?.messages || [];
      const lastAgent = [...msgs].reverse().find((m: { sender: string }) => m.sender === "AGENT");
      if (lastAgent?.content && tts) {
        speakAsAgent(lastAgent.content, {
          agentId: lastAgent.agentId || lastAgent.agentName || "live",
          name: lastAgent.agentName,
        });
      }
      onRefresh();
    } finally {
      setLoading(false);
    }
  }

  async function endMeeting() {
    await fetch("/api/meeting/live", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "end" }),
    });
    onRefresh();
    onClose();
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
    rec.onresult = (e: SpeechRecognitionEvent) => {
      void speak(e.results[0][0].transcript);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  return (
    <aside className="panel fixed inset-y-3 left-3 z-40 flex w-[min(100%,400px)] flex-col overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-blue-600/20 px-4 py-3">
        <div>
          <div className="text-sm font-bold text-blue-300">اجتماع مباشر</div>
          <div className="text-lg font-bold">{live.topic}</div>
          <div className="text-xs text-[var(--muted)]">الحضور: {live.attendeeIds.length}</div>
        </div>
        <div className="flex gap-1">
          <button type="button" className="btn-ghost text-xs text-red-300" onClick={() => void endMeeting()}>
            إنهاء
          </button>
          <button type="button" className="btn-ghost p-2" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {live.messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[92%] rounded-2xl px-3 py-2 text-sm ${
              m.sender === "CEO"
                ? "mr-auto bg-[var(--accent)]/30"
                : m.sender === "SYSTEM"
                  ? "mx-auto bg-white/5 text-[var(--muted)]"
                  : "ml-auto bg-white/10"
            }`}
          >
            {m.agentName && <div className="mb-0.5 text-[10px] text-[var(--muted)]">{m.agentName}</div>}
            {m.content}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="flex items-center gap-2 border-t border-[var(--line)] p-3">
        <button type="button" className={`btn-ghost p-2 ${listening ? "text-red-400" : ""}`} onClick={toggleMic}>
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <button type="button" className={`btn-ghost p-2 ${tts ? "text-teal-300" : ""}`} onClick={() => setTts((v) => !v)}>
          <Volume2 className="h-4 w-4" />
        </button>
        <input
          className="flex-1 rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2 text-sm outline-none"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void speak(input)}
          placeholder="تحدث للجميع..."
          disabled={loading}
        />
        <button type="button" className="btn-primary p-2" onClick={() => void speak(input)} disabled={loading}>
          <Send className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
