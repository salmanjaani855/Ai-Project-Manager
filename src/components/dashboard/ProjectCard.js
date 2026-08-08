import Link from "next/link";
import ProgressRing from "./ProgressRing";
import styles from "./ProjectCard.module.css";

export default function ProjectCard({ project }) {
  const members = Array.isArray(project?.members) ? project.members : [];

  return (
    <article className={styles.card}>
      <div className={styles.cardTop}>
        <div>
          <p className={styles.label}>Project:</p>
          <div className={styles.titleRow}>
            <h3 className={styles.projectName}>{project?.name || "Untitled"}</h3>
          </div>
          <p className={styles.meta}>
            {project?.completedTasks ?? 0}/{project?.taskCount ?? 0} tasks ·{" "}
            {project?.status || "Planning"}
          </p>
        </div>
        {project?.id ? (
          <Link href={`/projects/${project.id}`} className={styles.openLink}>
            Open
          </Link>
        ) : null}
      </div>

      <p className={styles.membersLabel}>Team Members:</p>
      {members.length === 0 ? (
        <p className={styles.noMembers}>
          No members yet.{" "}
          {project?.id ? (
            <Link href={`/projects/${project.id}`}>Add member</Link>
          ) : (
            "Open the project to add people."
          )}
        </p>
      ) : (
        <div className={styles.members}>
          {members.map((member, index) => (
            <div key={member.id || `${member.name}-${index}`} className={styles.member}>
              <div className={styles.avatar}>
                <img
                  src={member.avatar || "/assets/avatar-02.png"}
                  alt=""
                  width={42}
                  height={42}
                />
              </div>
              <p className={styles.memberName}>
                {(member.name || "Member").split(" ")[0]}
              </p>
              <p className={styles.memberRole}>{member.role || "Member"}</p>
            </div>
          ))}
        </div>
      )}

      <div className={styles.progressBlock}>
        <p className={styles.progressLabel}>Project Progress:</p>
        <ProgressRing value={project?.progress ?? 0} />
      </div>
    </article>
  );
}

export function AddProjectCard() {
  return (
    <Link href="/new-project" className={styles.addCard}>
      <h3 className={styles.addTitle}>Add Project</h3>
      <p className={styles.addCopy}>
        Create new project and customize it with your priority base UI kit
        element.
      </p>
      <span className={styles.addCta}>
        <span className={styles.plus}>
          <img src="/assets/icon-plus.svg" alt="" width={18} height={18} />
        </span>
        Create New Project
      </span>
    </Link>
  );
}
