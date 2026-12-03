import AppErrorBoundary from "@/components/AppErrorBoundary";
import OfficeApp from "@/components/OfficeApp";

export default function Home() {
  return (
    <AppErrorBoundary>
      <OfficeApp />
    </AppErrorBoundary>
  );
}
