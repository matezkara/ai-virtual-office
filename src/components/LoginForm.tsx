"use client";

import { FormEvent, useState } from "react";
import { Loader2, Lock, User } from "lucide-react";

type Props = {
  onSuccess: () => void;
};

export default function LoginForm({ onSuccess }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          typeof data?.error === "string" ? data.error : "فشل تسجيل الدخول"
        );
        return;
      }
      onSuccess();
    } catch {
      setError("تعذر الاتصال بالخادم");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(45,212,191,0.18),transparent_50%),radial-gradient(ellipse_at_80%_0%,rgba(251,191,36,0.12),transparent_45%),linear-gradient(165deg,#0b1220_0%,#132033_48%,#0e1a28_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-md rounded-2xl border border-white/10 bg-black/35 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-md"
      >
        <p className="mb-1 text-sm font-medium tracking-wide text-teal-200/90">
          المكتب الافتراضي الذكي
        </p>
        <h1 className="mb-2 text-3xl font-bold text-white">تسجيل الدخول</h1>
        <p className="mb-6 text-sm leading-relaxed text-white/65">
          أدخل اسم المستخدم وكلمة المرور للوصول إلى المكتب من أي جهاز — بدون حساب
          Cursor.
        </p>

        <label className="mb-4 block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/70">
            <User className="h-3.5 w-3.5" />
            اسم المستخدم
          </span>
          <input
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none ring-teal-400/40 placeholder:text-white/35 focus:ring-2"
            placeholder="admin"
            required
          />
        </label>

        <label className="mb-5 block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-white/70">
            <Lock className="h-3.5 w-3.5" />
            كلمة المرور
          </span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none ring-teal-400/40 placeholder:text-white/35 focus:ring-2"
            required
          />
        </label>

        {error && (
          <p className="mb-4 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-100">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-teal-500 to-teal-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          دخول
        </button>
      </form>
    </div>
  );
}
