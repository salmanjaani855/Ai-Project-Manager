import AppShell from "@/components/layout/AppShell";
import HelpView from "@/components/help/HelpView";

export default function HelpPage() {
  return (
    <AppShell activeNav="dashboard">
      <HelpView />
    </AppShell>
  );
}
