"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import LoginForm from "./LoginForm";
import OfficeApp from "./OfficeApp";

type MeState = {
  canWrite: boolean;
  passwordAuthConfigured: boolean;
  authMode: "password" | "cursor" | null;
  username: string | null;
};

export default function AuthGate() {
  const [me, setMe] = useState<MeState | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshMe = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setLoadError(
          typeof data?.error === "string" ? data.error : "تعذر التحقق من الجلسة"
        );
        setMe(null);
        return;
      }
      setMe({
        canWrite: data.canWrite === true,
        passwordAuthConfigured: data.passwordAuthConfigured === true,
        authMode: data.authMode ?? null,
        username: typeof data.username === "string" ? data.username : null,
      });
    } catch {
      setLoadError("تعذر الاتصال بالخادم");
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1220] text-teal-100">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (loadError && !me) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0b1220] px-4 text-center text-white">
        <p>{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void refreshMe();
          }}
          className="rounded-lg bg-teal-500/20 px-4 py-2 text-sm text-teal-100"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  // Password gate required when configured and not yet authenticated.
  if (me && !me.canWrite && me.passwordAuthConfigured) {
    return <LoginForm onSuccess={() => void refreshMe()} />;
  }

  // No owner secrets yet → setup hint (do not treat every visitor as owner).
  if (me && !me.canWrite && !me.passwordAuthConfigured) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b1220] px-4 text-center text-white">
        <h1 className="text-2xl font-bold">المكتب الافتراضي الذكي</h1>
        <p className="max-w-md text-sm leading-relaxed text-white/70">
          صلاحيات المدير غير جاهزة على الخادم بعد. تأكد أن{" "}
          <code className="text-teal-200">ADMIN_USER</code> و{" "}
          <code className="text-teal-200">ADMIN_PASSWORD_HASH</code> محفوظان في{" "}
          <a
            className="text-teal-300 underline"
            href="https://cursor.com/dashboard/apps/security/secrets"
            target="_blank"
            rel="noreferrer"
          >
            أسرار التطبيق
          </a>
          ، ثم انتظر انتهاء إعادة النشر واضغط تحديث. يمكن وضع كلمة المرور مباشرة في{" "}
          <code className="text-teal-200">ADMIN_PASSWORD_HASH</code> أو ناتج{" "}
          <code className="text-teal-200">node scripts/hash-password.mjs</code>.
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void refreshMe();
          }}
          className="rounded-lg bg-teal-500/20 px-4 py-2 text-sm text-teal-100"
        >
          تحديث الحالة
        </button>
      </div>
    );
  }

  return <OfficeApp />;
}
