"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "Tahoma, Arial, sans-serif", padding: 24, textAlign: "center" }}>
        <h1>خطأ في التطبيق</h1>
        <p>{error.message || "Client-side exception"}</p>
        <button type="button" onClick={() => reset()}>
          إعادة المحاولة
        </button>
      </body>
    </html>
  );
}
