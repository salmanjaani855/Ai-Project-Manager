import Link from "next/link";
import styles from "./SchedulePanel.module.css";

const ICONS = [
  "/assets/icon-schedule-team.png",
  "/assets/icon-schedule-presentation.png",
  "/assets/icon-schedule-roundtable.png",
  "/assets/icon-schedule-team.png",
];

function formatDue(value) {
  if (!value) return "Upcoming";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Upcoming";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function SchedulePanel({ milestones = [] }) {
  const preview = milestones.slice(0, 5);

  return (
    <section className={styles.panel} id="schedule" aria-label="Today's schedule">
      <h2 className={styles.title}>Today&apos;s Schedule</h2>
      {preview.length === 0 ? (
        <p className={styles.empty}>
          No upcoming milestones today. Due dates from your projects will appear
          here.
        </p>
      ) : (
        <div className={styles.list}>
          {preview.map((item, index) => (
            <Link
              key={item.id}
              href={`/projects/${item.projectId}`}
              className={styles.item}
            >
              <div className={styles.iconWell}>
                <img
                  src={ICONS[index % ICONS.length]}
                  alt=""
                  width={28}
                  height={28}
                />
              </div>
              <div>
                <p className={styles.time}>{formatDue(item.dueDate)}</p>
                <p className={styles.eventTitle}>{item.title}</p>
                <p className={styles.place}>at {item.projectName}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
      <Link href="/schedule" className={styles.seeMore}>
        See More
      </Link>
    </section>
  );
}
