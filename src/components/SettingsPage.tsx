"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";

type EnvSlot = { name: string; configured: boolean; last4: string | null };
type DbKey = {
  id: string;
  key: string;
  label: string;
  last4: string;
  updatedAt: string;
};

type SettingsPayload = {
  envKeys: EnvSlot[];
  dbKeys: DbKey[];
  model: string;
  modelOverride: string;
  baseUrl: string;
  baseUrlOverride: string;
  dbWarning?: string | null;
  secretsDashboard: string;
};

export default function SettingsPage() {
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newLabel, setNewLabel] = useState("");
  const [newValue, setNewValue] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editValue, setEditValue] = useState("");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          typeof json?.error === "string" ? json.error : "تعذر تحميل الإعدادات"
        );
        setData(null);
        return;
      }
      setData(json as SettingsPayload);
      setModel(json.modelOverride || json.model || "");
      setBaseUrl(json.baseUrlOverride || "");
    } catch {
      setError("تعذر الاتصال بالخادم");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(typeof json?.error === "string" ? json.error : "فشل الحفظ");
        return false;
      }
      setNote("تم الحفظ");
      await load();
      return true;
    } catch {
      setError("تعذر الاتصال بالخادم");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onAdd(e: FormEvent) {
    e.preventDefault();
    const ok = await post({
      label: newLabel.trim() || "مفتاح AI إضافي",
      value: newValue,
    });
    if (ok) {
      setNewLabel("");
      setNewValue("");
    }
  }

  async function onUpdate(e: FormEvent) {
    e.preventDefault();
    if (!editId) return;
    const ok = await post({
      id: editId,
      label: editLabel.trim() || "مفتاح AI",
      value: editValue,
    });
    if (ok) {
      setEditId(null);
      setEditLabel("");
      setEditValue("");
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm("حذف هذا المفتاح من قاعدة البيانات؟")) return;
    await post({ action: "delete_key", id });
  }

  async function onSaveModel(e: FormEvent) {
    e.preventDefault();
    await post({ action: "save_model", model, baseUrl });
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-teal-100">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="brand-title text-2xl font-black md:text-3xl">
            إعدادات الذكاء الاصطناعي
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            أضف أكثر من مفتاح Gemini أو عدّل الموجود — يُجرَّب بالتناوب عند الفشل أو المهلة.
          </p>
        </div>
        <Link href="/" className="btn-ghost">
          <ArrowRight className="h-4 w-4" /> العودة للمكتب
        </Link>
      </div>

      {(error || note) && (
        <p
          className={`rounded-xl border px-3 py-2 text-sm ${
            error
              ? "border-amber-500/40 bg-amber-500/10 text-amber-100"
              : "border-teal-500/40 bg-teal-500/10 text-teal-50"
          }`}
        >
          {error || note}
        </p>
      )}

      <section className="panel space-y-3 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-teal-100">
          <KeyRound className="h-4 w-4" /> مفاتيح الاستضافة (App Secrets)
        </h2>
        <p className="text-xs text-[var(--muted)]">
          تُدار من لوحة الأسرار ولا تُعرض هنا بالكامل. لإضافة/تدوير{" "}
          <code className="text-teal-200">AI_API_KEY</code> و{" "}
          <code className="text-teal-200">AI_API_KEY_2</code> و{" "}
          <code className="text-teal-200">AI_API_KEY_3</code>:
        </p>
        <a
          className="inline-block text-sm text-teal-300 underline"
          href={data?.secretsDashboard || "https://cursor.com/dashboard/apps/security/secrets"}
          target="_blank"
          rel="noreferrer"
        >
          فتح أسرار التطبيق
        </a>
        <ul className="space-y-2 text-sm">
          {(data?.envKeys || []).map((slot) => (
            <li
              key={slot.name}
              className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-black/20 px-3 py-2"
            >
              <span className="font-mono text-xs">{slot.name}</span>
              <span className={slot.configured ? "text-teal-200" : "text-[var(--muted)]"}>
                {slot.configured ? `مضبوط ${slot.last4}` : "غير مضبوط"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel space-y-4 p-4">
        <h2 className="text-sm font-semibold text-teal-100">مفاتيح إضافية في قاعدة البيانات</h2>
        <p className="text-xs text-[var(--muted)]">
          تظهر مموّهة فقط. تُستخدم تلقائياً مع مفاتيح الاستضافة عند التنفيذ والمحادثة.
        </p>
        {data?.dbWarning && (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
            مفاتيح قاعدة البيانات غير متاحة الآن: {data.dbWarning}
          </p>
        )}

        <ul className="space-y-2">
          {(data?.dbKeys || []).length === 0 && (
            <li className="text-sm text-[var(--muted)]">لا توجد مفاتيح إضافية بعد.</li>
          )}
          {(data?.dbKeys || []).map((k) => (
            <li
              key={k.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-black/20 px-3 py-2 text-sm"
            >
              <div>
                <div className="font-medium">{k.label}</div>
                <div className="text-xs text-[var(--muted)]">{k.last4}</div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() => {
                    setEditId(k.id);
                    setEditLabel(k.label);
                    setEditValue("");
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" /> تعديل
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy}
                  onClick={() => void onDelete(k.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> حذف
                </button>
              </div>
            </li>
          ))}
        </ul>

        {editId && (
          <form onSubmit={onUpdate} className="space-y-2 rounded-xl border border-teal-500/30 bg-teal-500/5 p-3">
            <p className="text-xs text-teal-100/90">تعديل المفتاح — أدخل القيمة الجديدة كاملة</p>
            <input
              className="w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 text-sm"
              placeholder="التسمية"
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
            />
            <input
              className="w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 font-mono text-sm"
              placeholder="قيمة المفتاح الجديدة"
              type="password"
              autoComplete="off"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              required
              minLength={8}
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                حفظ التعديل
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setEditId(null);
                  setEditValue("");
                }}
              >
                إلغاء
              </button>
            </div>
          </form>
        )}

        <form onSubmit={onAdd} className="space-y-2 border-t border-[var(--line)] pt-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Plus className="h-4 w-4" /> إضافة مفتاح
          </p>
          <input
            className="w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 text-sm"
            placeholder="تسمية (اختياري)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <input
            className="w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 font-mono text-sm"
            placeholder="AIza… أو مفتاح Gemini"
            type="password"
            autoComplete="off"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            required
            minLength={8}
          />
          <button type="submit" className="btn-primary" disabled={busy || newValue.trim().length < 8}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            إضافة
          </button>
        </form>
      </section>

      <section className="panel space-y-3 p-4">
        <h2 className="text-sm font-semibold text-teal-100">النموذج وقاعدة OpenAI-compat</h2>
        <form onSubmit={onSaveModel} className="space-y-2">
          <label className="block text-xs text-[var(--muted)]">
            AI_MODEL
            <input
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 font-mono text-sm"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="gemini-3.6-flash"
            />
          </label>
          <label className="block text-xs text-[var(--muted)]">
            AI_BASE_URL (اختياري)
            <input
              className="mt-1 w-full rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2 font-mono text-sm"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="اتركه فارغاً للمسار الافتراضي"
              dir="ltr"
            />
          </label>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            حفظ النموذج
          </button>
        </form>
      </section>
    </main>
  );
}
