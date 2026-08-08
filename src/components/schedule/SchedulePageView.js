"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buildUpcomingMilestones } from "@/lib/dashboard";
import styles from "./SchedulePageView.module.css";

const ICONS = [
  "/assets/icon-schedule-team.png",
  "/assets/icon-schedule-presentation.png",
  "/assets/icon-schedule-roundtable.png",
];

function formatDue(value) {
  if (!value) return "Upcoming";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Upcoming";
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SchedulePageView() {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/projects", { credentials: "include" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not load schedule.");
        }
        const now = new Date();
        const startOfToday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
        );
        const projects = (data.projects || []).map((project) => ({
          _id: project.id,
          name: project.name,
          milestones: project.milestones || [],
        }));
        if (!cancelled) {
          setMilestones(buildUpcomingMilestones(projects, startOfToday));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load schedule.");
          setMilestones([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Schedule</h1>
          <p className={styles.subtitle}>
            All upcoming milestones from your projects, sorted by due date.
          </p>
        </div>
        <Link href="/dashboard" className={styles.backBtn}>
          Back to dashboard
        </Link>
      </div>

      <section className={styles.panel}>
        {loading ? <p className={styles.muted}>Loading schedule…</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
        {!loading && !error && milestones.length === 0 ? (
          <p className={styles.muted}>
            No upcoming milestones. Add due dates on project milestones to
            populate this list.
          </p>
        ) : null}
        <div className={styles.list}>
          {milestones.map((item, index) => (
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
      </section>
    </div>
  );
}
