"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./ActivitiesPageView.module.css";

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

export default function ActivitiesPageView() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/activities", {
          credentials: "include",
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not load activities.");
        }
        if (!cancelled) setActivities(data.activities || []);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load activities.");
          setActivities([]);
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
          <h1 className={styles.title}>Project activities</h1>
          <p className={styles.subtitle}>
            Full history of project creates and updates across your workspace.
          </p>
        </div>
        <Link href="/dashboard" className={styles.backBtn}>
          Back to dashboard
        </Link>
      </div>

      <section className={styles.panel}>
        {loading ? <p className={styles.muted}>Loading activities…</p> : null}
        {error ? <p className={styles.error}>{error}</p> : null}
        {!loading && !error && activities.length === 0 ? (
          <p className={styles.muted}>
            No activity yet. Create a project to get started.
          </p>
        ) : null}
        <div className={styles.list}>
          {activities.map((item, index) => (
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
                <p className={styles.name}>{item.projectName}</p>
                <p className={styles.message}>{item.message}</p>
                <p className={styles.time}>{relativeTime(item.timestamp)}</p>
              </div>
              <Link
                href={`/projects/${item.projectId}`}
                className={styles.open}
              >
                Open
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
