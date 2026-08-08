import AppShell from "@/components/layout/AppShell";
import PagePanel from "@/components/ui/PagePanel";

export default function SettingsPage() {
  return (
    <AppShell activeNav="settings">
      <PagePanel
        title="Settings"
        description="Account settings and password changes will live here. Use the profile menu or sidebar logout to sign out."
        primaryHref="/dashboard"
        primaryLabel="Back to Dashboard"
      />
    </AppShell>
  );
}
