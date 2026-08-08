import AppShell from "@/components/layout/AppShell";
import NewProjectForm from "@/components/new-project/NewProjectForm";

export default function NewProjectPage() {
  return (
    <AppShell activeNav="new-project">
      <NewProjectForm />
    </AppShell>
  );
}
