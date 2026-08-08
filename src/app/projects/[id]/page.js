import AppShell from "@/components/layout/AppShell";
import ProjectDetailEditor from "@/components/projects/ProjectDetailEditor";

export default async function ProjectDetailPage({ params }) {
  const { id } = await params;

  return (
    <AppShell activeNav="projects">
      <ProjectDetailEditor projectId={id} />
    </AppShell>
  );
}
