"use client";

import { useState } from "react";
import { Inbox, MessageCircle, Phone } from "lucide-react";
import type { ReceptionRequestDTO } from "@/lib/types";
import { writeAuthHeaders } from "@/lib/writeToken";

type Props = {
  items: ReceptionRequestDTO[];
  canMutate: boolean;
  onRefresh: () => void;
  receptionPhone?: string;
  receptionPhoneConfigured?: boolean;
};

const CHANNEL_LABEL: Record<string, string> = {
  telegram: "تليجرام",
  whatsapp: "واتساب",
  mock: "تجريبي",
  local: "محلي",
};

export default function ReceptionQueue({
  items,
  canMutate,
  onRefresh,
  receptionPhone = "",
  receptionPhoneConfigured = false,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState("طلب تجريبي");
  const [body, setBody] = useState("مرحباً من واجهة الاستقبال المحلية");

  async function mark(id: string, status: string) {
    if (!canMutate) return;
    setBusy(true);
    try {
      await fetch("/api/reception", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...writeAuthHeaders(),
        },
        body: JSON.stringify({ action: "update", id, status }),
      });
      onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function addMock() {
    if (!canMutate) return;
    setBusy(true);
    try {
      await fetch("/api/reception", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...writeAuthHeaders(),
        },
        body: JSON.stringify({
          action: "create",
          channel: "mock",
          subject,
          body,
          senderName: "عميل محلي",
        }),
      });
      onRefresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 p-2">
      <div className="flex items-center gap-2 text-sm font-bold">
        <Inbox className="h-4 w-4" /> طابور الاستقبال
      </div>

      {/* Public contact number — unmistakable */}
      <div className="rounded-2xl border-2 border-violet-400/50 bg-violet-500/15 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-violet-200/90">
          <Phone className="h-4 w-4" />
          رقم التواصل العام للعملاء
        </div>
        {receptionPhoneConfigured && receptionPhone ? (
          <a
            href={`tel:${receptionPhone.replace(/\s+/g, "")}`}
            className="mt-1 block text-2xl font-black tracking-wide text-white dir-ltr text-left"
            dir="ltr"
          >
            {receptionPhone}
          </a>
        ) : (
          <p className="mt-1 text-sm text-amber-100">
            غير مضبوط — أضف السر <code className="text-xs">RECEPTION_PHONE</code> ثم أعد النشر
          </p>
        )}
        <p className="mt-1 text-[11px] text-[var(--muted)]">
          يُعرض للعملاء؛ الوارد الرقمي الأساسي عبر تليجرام
        </p>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-black/15 px-3 py-2 text-[11px] text-[var(--muted)] leading-relaxed">
        القناة النشطة: <span className="text-sky-200">تليجرام</span> عبر{" "}
        <code className="text-[10px] text-slate-200">/api/webhooks/telegram</code>
        . أنشئ بوتاً من BotFather، ضع <code className="text-[10px]">TELEGRAM_BOT_TOKEN</code> في
        الأسرار، ثم اضبط الـ webhook على عنوان التطبيق المباشر + هذا المسار. واتساب غير مفعّل حالياً.
      </div>

      {canMutate && (
        <div className="rounded-xl border border-[var(--line)] bg-black/20 p-3 space-y-2">
          <div className="text-xs text-[var(--muted)]">
            استقبال محلي للتجربة (بدون تليجرام)
          </div>
          <input
            className="w-full rounded-lg border border-[var(--line)] bg-black/20 px-2 py-1.5 text-sm"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="الموضوع"
          />
          <textarea
            className="w-full rounded-lg border border-[var(--line)] bg-black/20 px-2 py-1.5 text-sm"
            rows={2}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <button
            type="button"
            className="btn-primary text-xs"
            disabled={busy}
            onClick={() => void addMock()}
          >
            <MessageCircle className="h-3.5 w-3.5" /> إضافة طلب
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {items.length === 0 && (
          <p className="text-xs text-[var(--muted)]">لا توجد طلبات واردة</p>
        )}
        {items.map((r) => (
          <div key={r.id} className="rounded-xl border border-[var(--line)] p-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-semibold">{r.subject}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                {CHANNEL_LABEL[r.channel] || r.channel} · {r.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)] line-clamp-3">{r.body}</p>
            <div className="mt-1 text-[10px] text-[var(--muted)]">
              {r.senderName || "—"}
              {r.assignedTo ? ` → ${r.assignedTo}` : ""}
            </div>
            {canMutate && r.status === "NEW" && (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  className="btn-primary flex-1 text-xs"
                  disabled={busy}
                  onClick={() => void mark(r.id, "IN_PROGRESS")}
                >
                  قيد المعالجة
                </button>
                <button
                  type="button"
                  className="btn-ghost flex-1 text-xs"
                  disabled={busy}
                  onClick={() => void mark(r.id, "DONE")}
                >
                  إغلاق
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
