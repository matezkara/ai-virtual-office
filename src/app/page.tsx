import AppErrorBoundary from "@/components/AppErrorBoundary";
import AuthGate from "@/components/AuthGate";

export default function Home() {
  return (
    <AppErrorBoundary>
      <AuthGate />
    </AppErrorBoundary>
  );
}
