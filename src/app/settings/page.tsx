"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import SettingsPage from "@/components/SettingsPage";

export default function SettingsRoute() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.canWrite) {
          router.replace("/");
          return;
        }
        if (!cancelled) setReady(true);
      } catch {
        router.replace("/");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-teal-100">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return <SettingsPage />;
}
