import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "المكتب الافتراضي الذكي",
  description: "محاكاة مكتب عربي تفاعلي مع موظفين ذكيين",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
