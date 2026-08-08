"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PRIORITIES, PROJECT_STATUSES } from "@/lib/constants";
import styles from "./ProjectsListView.module.css";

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

function TrashIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function ProjectsListView() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("newest");
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/projects", { credentials: "include" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Could not load projects.");
        }
        if (!cancelled) setProjects(data.projects || []);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load projects.");
          setProjects([]);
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

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let list = [...projects];

    if (query) {
      list = list.filter((project) =>
        (project.name || "").toLowerCase().includes(query),
      );
    }
    if (status) {
      list = list.filter((project) => project.status === status);
    }
    if (priority) {
      list = list.filter((project) => project.priority === priority);
    }

    list.sort((a, b) => {
      if (sort === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sort === "due") {
        return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
      }
      if (sort === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return list;
  }, [projects, search, status, priority, sort]);

  async function handleDeleteProject(project, event) {
    event.preventDefault();
    event.stopPropagation();

    if (deletingId) return;

    const projectId = project?.id || project?._id;
    if (!projectId) {
      setError("Could not delete the project (missing id).");
      return;
    }

    const label = project.name || "this project";
    if (
      !window.confirm(
        `Delete "${label}"? This permanently removes the whole project.`,
      )
    ) {
      return;
    }

    setDeletingId(projectId);
    setError("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "Could not delete the project.");
      }
      setProjects((prev) =>
        prev.filter((item) => (item.id || item._id) !== projectId),
      );
    } catch (err) {
      setError(err.message || "Could not delete the project.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>All projects</h1>
          <p className={styles.subtitle}>
            Search, filter, and open any project to edit tasks and team members.
          </p>
        </div>
        <Link href="/new-project" className={styles.primaryBtn}>
          New project
        </Link>
      </div>

      <div className={styles.filters}>
        <input
          className={styles.search}
          type="search"
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={styles.select}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <select
          className={styles.select}
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <select
          className={styles.select}
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort projects"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
          <option value="due">Due date</option>
        </select>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      {loading ? (
        <p className={styles.muted}>Loading projects…</p>
      ) : filtered.length === 0 ? (
        <p className={styles.muted}>
          No projects match your filters.{" "}
          <Link href="/new-project">Create one</Link>.
        </p>
      ) : (
        <div className={styles.table}>
          <div className={styles.tableHead} aria-hidden="true">
            <span>Project</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Due</span>
            <span>Progress</span>
            <span>Actions</span>
          </div>
          <div className={styles.tableBody}>
            {filtered.map((project) => (
              <div key={project.id} className={styles.row}>
                <Link
                  href={`/projects/${project.id}`}
                  className={styles.rowLink}
                >
                  <span className={styles.name}>{project.name}</span>
                  <span>{project.status}</span>
                  <span>{project.priority}</span>
                  <span>{formatDate(project.dueDate)}</span>
                  <span>
                    {project.completedTasks}/{project.taskCount} ·{" "}
                    {project.progress ?? 0}%
                  </span>
                </Link>
                <button
                  type="button"
                  className={`${styles.deleteBtn} ${
                    deletingId === project.id ? styles.deleteBtnBusy : ""
                  }`}
                  onClick={(event) => handleDeleteProject(project, event)}
                  disabled={deletingId !== null}
                  aria-label={`Delete project ${project.name || ""}`.trim()}
                  title="Delete project"
                >
                  {deletingId === project.id ? (
                    <span className={styles.deleteSpinner} aria-hidden />
                  ) : (
                    <TrashIcon />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
