"use client";

import { useEffect, useState } from "react";
import ProjectCard, { AddProjectCard } from "./ProjectCard";
import RecentProjectsTable from "./RecentProjectsTable";
import ProjectOverview from "./ProjectOverview";
import ActivitiesPanel from "./ActivitiesPanel";
import SchedulePanel from "./SchedulePanel";
import styles from "./DashboardView.module.css";

const EMPTY = {
  counts: {
    total: 0,
    byStatus: {
      Planning: 0,
      "In Progress": 0,
      "On Hold": 0,
      Completed: 0,
    },
    totalTasks: 0,
    completedTasks: 0,
  },
  summaryProjects: [],
  riskBreakdown: { Low: 0, Medium: 0, High: 0 },
  monthlySeries: [],
  recentActivity: [],
  upcomingMilestones: [],
};

function EmptyCard({ children }) {
  return (
    <div
      style={{
        minHeight: 360,
        borderRadius: 12,
        background: "linear-gradient(to right, #1D5BA9, #0A325A)",
        boxShadow: "var(--shadow-raised-card)",
        display: "grid",
        placeItems: "center",
        padding: 28,
        color: "var(--color-text-muted)",
        textAlign: "center",
        fontSize: 14,
        lineHeight: 1.45,

      }}
    >
      {children}
    </div>
  );
}

export default function DashboardView() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/dashboard");
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || "Could not load dashboard.");
        }
        if (!cancelled) setData({ ...EMPTY, ...payload });
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load dashboard.");
          setData(EMPTY);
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

  const summary = data.summaryProjects?.slice(0, 2) ?? [];

  return (
    <div className={styles.page}>
      <div className={styles.main}>
        {error ? (
          <div className={`${styles.banner} ${styles.bannerError}`} role="alert">
            {error}
          </div>
        ) : null}

        {!loading && data.counts.total === 0 && !error ? (
          <div className={styles.banner}>
            Welcome — you have no projects yet. Use{" "}
            <a href="/new-project">Create New Project</a> to get started. Charts
            and tables below stay ready for your data.
          </div>
        ) : null}

        <section
          className={styles.cards}
          aria-label="Project summary"
          aria-busy={loading}
        >
          {loading ? (
            <>
              <div className={styles.skeleton} />
              <div className={styles.skeleton} />
            </>
          ) : (
            <>
              {summary.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
              {summary.length === 0 ? (
                <>
                  <EmptyCard className='cardss'> 
                    No project cards yet.
                    <br />
                    Progress rings appear once you add a project.
                  </EmptyCard>
                  <EmptyCard>
                    Your second active project will show here.
                  </EmptyCard>
                </>
              ) : null}
              {summary.length === 1 ? (
                <EmptyCard>Add another project to fill this slot.</EmptyCard>
              ) : null}
            </>
          )}
          <AddProjectCard />
        </section>

        <RecentProjectsTable projects={data.summaryProjects} />
        <ProjectOverview data={data} />
      </div>

      <aside className={styles.right}>
        <ActivitiesPanel activities={data.recentActivity} />
        <SchedulePanel milestones={data.upcomingMilestones} />
      </aside>
    </div>
  );
}
