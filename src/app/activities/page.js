import AppShell from "@/components/layout/AppShell";
import ActivitiesPageView from "@/components/activities/ActivitiesPageView";

export default function ActivitiesPage() {
  return (
    <AppShell activeNav="dashboard">
      <ActivitiesPageView />
    </AppShell>
  );
}
