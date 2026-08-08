import Link from "next/link";
import styles from "./RecentProjectsTable.module.css";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(status) {
  if (status === "In Progress") return "In Process";
  if (status === "Planning") return "Open";
  return status || "Open";
}

export default function RecentProjectsTable({ projects = [] }) {
  const rows = projects.slice(0, 5);

  if (!rows.length) {
    return (
      <div className={styles.wrap}>
        <div className={styles.empty}>
          No recent projects yet. Create your first project to populate this
          table.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header} aria-hidden="true">
        <span>Recent Projects</span>
        <span>Created</span>
        <span>Priority</span>
        <span>Due</span>
        <span>Stats</span>
      </div>
      <div className={styles.scroll}>
        {rows.map((project) => (
          <a
            key={project.id}
            href={`/projects/${project.id}`}
            className={styles.row}
          >
            <div className={styles.projectCell}>
              <span className={styles.badge}>
                {(project.name || "?").charAt(0).toUpperCase()}
              </span>
              <span>{project.name}</span>
            </div>
            <span>{formatDate(project.createdAt)}</span>
            <span>{project.priority || "Medium"}</span>
            <span>{formatDate(project.dueDate)}</span>
            <span>{statusLabel(project.status)}</span>
          </a>
        ))}
      </div>
      <div className={styles.footer}>
        <Link href="/projects" className={styles.seeMore}>
          See More
        </Link>
      </div>
    </div>
  );
}
