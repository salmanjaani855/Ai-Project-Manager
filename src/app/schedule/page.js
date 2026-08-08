import AppShell from "@/components/layout/AppShell";
import SchedulePageView from "@/components/schedule/SchedulePageView";

export default function SchedulePage() {
  return (
    <AppShell activeNav="dashboard">
      <SchedulePageView />
    </AppShell>
  );
}
