import AppShell from "@/components/layout/AppShell";
import ProjectsListView from "@/components/projects/ProjectsListView";

export default function ProjectsPage() {
  return (
    <AppShell activeNav="projects">
      <ProjectsListView />
    </AppShell>
  );
}
