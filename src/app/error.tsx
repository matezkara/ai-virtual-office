"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-lg font-bold">تعذر عرض الصفحة</p>
      <p className="max-w-md text-sm text-[var(--muted)]">
        {error.message || "خطأ في التطبيق"}
      </p>
      <button type="button" className="btn-primary" onClick={() => reset()}>
        إعادة المحاولة
      </button>
    </div>
  );
}
