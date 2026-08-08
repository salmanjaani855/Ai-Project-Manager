import Link from "next/link";
import styles from "./ActivitiesPanel.module.css";

const AVATARS = [
  "/assets/avatar-06.png",
  "/assets/avatar-07.png",
  "/assets/avatar-08.png",
  "/assets/avatar-09.png",
  "/assets/avatar-10.png",
  "/assets/avatar-11.png",
  "/assets/avatar-12.png",
  "/assets/avatar-13.png",
];

function relativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function ActivitiesPanel({ activities = [] }) {
  const preview = activities.slice(0, 5);

  return (
    <section className={styles.panel} aria-label="Project activities">
      <h2 className={styles.title}>Project Activities</h2>
      {preview.length === 0 ? (
        <p className={styles.empty}>
          Activity will show here once you create or update projects.
        </p>
      ) : (
        <div className={styles.list}>
          {preview.map((item, index) => (
            <div key={item.id} className={styles.item}>
              <div className={styles.avatar}>
                <img
                  src={AVATARS[index % AVATARS.length]}
                  alt=""
                  width={48}
                  height={48}
                />
              </div>
              <div>
                <p className={styles.name}>{item.projectName || "Project"}</p>
                <p className={styles.message}>{item.message}</p>
                <p className={styles.time}>{relativeTime(item.timestamp)}</p>
              </div>
              <Link
                href={`/projects/${item.projectId}`}
                className={styles.arrow}
                aria-label="Open project"
              >
                <img src="/assets/icon-chevron-lg.svg" alt="" width={10} height={10} />
              </Link>
            </div>
          ))}
        </div>
      )}
      <Link href="/activities" className={styles.seeMore}>
        See More
      </Link>
    </section>
  );
}
