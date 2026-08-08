"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PRIORITIES,
  PROJECT_STATUSES,
  SEVERITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from "@/lib/constants";
import { MEMBER_AVATARS, pickMemberAvatar } from "@/lib/avatars";
import formStyles from "@/components/new-project/NewProjectForm.module.css";
import styles from "./ProjectDetailEditor.module.css";

const EMPTY_TASK = {
  title: "",
  description: "",
  estimatedHours: 0,
  priority: "Medium",
  status: "todo",
  dueDate: "",
  assignee: "",
};

const EMPTY_MILESTONE = {
  title: "",
  dueDate: "",
  order: 1,
};

const EMPTY_RISK = {
  risk: "",
  severity: "Medium",
  mitigation: "",
};

function dateInputValue(value) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  try {
    return new Date(value).toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function normalizeProject(project) {
  const source = project && typeof project === "object" ? project : {};
  const estimate = source.estimate ?? {};
  const timeline = source.timeline ?? {};

  return {
    name: source.name ?? "",
    status: source.status ?? "Planning",
    priority: source.priority ?? "Medium",
    dueDate: dateInputValue(source.dueDate),
    clientMessage: source.clientMessage ?? "",
    tasks: Array.isArray(source.tasks)
      ? source.tasks.map((task) => ({
          id: task?._id ?? task?.id ?? null,
          title: task?.title ?? "",
          description: task?.description ?? "",
          estimatedHours: Number(task?.estimatedHours) || 0,
          priority: task?.priority ?? "Medium",
          status: task?.status ?? "todo",
          dueDate: dateInputValue(task?.dueDate),
          assignee: task?.assignee ?? "",
        }))
      : [],
    timeline: {
      startDate: dateInputValue(timeline.startDate),
      endDate: dateInputValue(timeline.endDate),
      durationDays: Number(timeline.durationDays) || 0,
      description: timeline.description ?? "",
    },
    milestones: Array.isArray(source.milestones)
      ? source.milestones.map((milestone, index) => ({
          title: milestone?.title ?? "",
          dueDate: dateInputValue(milestone?.dueDate),
          order: Number(milestone?.order) || index + 1,
        }))
      : [],
    estimate: {
      totalHours: Number(estimate.totalHours) || 0,
      hourlyRate: Number(estimate.hourlyRate) || 0,
      totalCost: Number(estimate.totalCost) || 0,
      currency: estimate.currency ?? "USD",
      note: estimate.note ?? "",
    },
    risks: Array.isArray(source.risks)
      ? source.risks.map((entry) => ({
          risk: entry?.risk ?? "",
          severity: entry?.severity ?? "Medium",
          mitigation: entry?.mitigation ?? "",
        }))
      : [],
    members: Array.isArray(source.members)
      ? source.members.map((member, index) => ({
          name: member?.name ?? "",
          role: member?.role ?? "",
          avatar: member?.avatar || pickMemberAvatar(index),
        }))
      : [],
  };
}

function cloneForm(form) {
  return JSON.parse(JSON.stringify(form));
}

async function readErrorMessage(response) {
  try {
    const data = await response.json();
    if (typeof data?.error === "string" && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Fall through.
  }
  return `Request failed (${response.status}).`;
}

export default function ProjectDetailEditor({ projectId }) {
  const router = useRouter();
  const [form, setForm] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newMember, setNewMember] = useState({
    name: "",
    role: "",
    avatar: MEMBER_AVATARS[0],
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/projects/${projectId}`, {
          credentials: "include",
        });
        if (!response.ok) {
          throw new Error(await readErrorMessage(response));
        }
        const data = await response.json();
        const normalized = normalizeProject(data.project);
        if (!cancelled) {
          setForm(normalized);
          setSavedSnapshot(cloneForm(normalized));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load project.");
          setForm(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  function updateForm(patch) {
    setForm((current) => ({ ...current, ...patch }));
    setSuccess("");
  }

  function updateTimeline(field, value) {
    setForm((current) => ({
      ...current,
      timeline: { ...current.timeline, [field]: value },
    }));
    setSuccess("");
  }

  function updateEstimate(field, value) {
    setForm((current) => {
      const estimate = { ...current.estimate, [field]: value };
      const hours = Number(estimate.totalHours) || 0;
      const rate = Number(estimate.hourlyRate) || 0;
      if (field === "totalHours" || field === "hourlyRate") {
        estimate.totalCost = Math.round(hours * rate * 100) / 100;
      }
      return { ...current, estimate };
    });
    setSuccess("");
  }

  function updateListItem(listKey, index, field, value) {
    setForm((current) => {
      const list = [...(current[listKey] ?? [])];
      list[index] = { ...list[index], [field]: value };
      return { ...current, [listKey]: list };
    });
    setSuccess("");
  }

  function removeListItem(listKey, index) {
    setForm((current) => ({
      ...current,
      [listKey]: (current[listKey] ?? []).filter((_, i) => i !== index),
    }));
    setSuccess("");
  }

  function addListItem(listKey, blank) {
    setForm((current) => {
      const list = [...(current[listKey] ?? [])];
      if (listKey === "milestones") {
        list.push({ ...blank, order: list.length + 1 });
      } else {
        list.push({ ...blank });
      }
      return { ...current, [listKey]: list };
    });
    setSuccess("");
  }

  function handleCancel() {
    if (!savedSnapshot) return;
    setForm(cloneForm(savedSnapshot));
    setError("");
    setSuccess("Changes discarded.");
    setNewMember({
      name: "",
      role: "",
      avatar: pickMemberAvatar(savedSnapshot.members.length),
    });
  }

  function handleAddMember(event) {
    event.preventDefault();
    const name = newMember.name.trim();
    if (!name) {
      setError("Member name is required.");
      return;
    }
    setForm((current) => ({
      ...current,
      members: [
        ...current.members,
        {
          name,
          role: newMember.role.trim(),
          avatar: newMember.avatar || pickMemberAvatar(current.members.length),
        },
      ],
    }));
    setNewMember({
      name: "",
      role: "",
      avatar: pickMemberAvatar((form?.members.length ?? 0) + 1),
    });
    setError("");
    setSuccess("");
  }

  async function handleDeleteTask(index, event) {
    event.stopPropagation();
    const task = form?.tasks[index];
    if (!task) return;

    // Unsaved tasks only exist in local state — no API call needed.
    if (!task.id) {
      removeListItem("tasks", index);
      return;
    }

    setDeletingTaskId(task.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeTaskId: task.id }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response));
        return;
      }

      const removeById = (list) => list.filter((t) => t.id !== task.id);
      setForm((current) => ({ ...current, tasks: removeById(current.tasks) }));
      setSavedSnapshot((current) =>
        current ? { ...current, tasks: removeById(current.tasks) } : current,
      );
      setSuccess("Task deleted.");
      router.refresh();
    } catch {
      setError("Network error while deleting the task. Please try again.");
    } finally {
      setDeletingTaskId(null);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!form) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          status: form.status,
          priority: form.priority,
          dueDate: form.dueDate || form.timeline?.endDate || null,
          estimate: form.estimate,
          timeline: form.timeline,
          tasks: form.tasks,
          milestones: form.milestones,
          risks: form.risks,
          members: form.members,
        }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response));
        return;
      }

      const data = await response.json();
      const normalized = normalizeProject(data.project);
      setForm(normalized);
      setSavedSnapshot(cloneForm(normalized));
      setSuccess("Project updated.");
      router.refresh();
    } catch {
      setError("Network error while saving. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className={formStyles.panel}>
        <p className={formStyles.hint}>Loading project…</p>
      </div>
    );
  }

  if (!form) {
    return (
      <div className={formStyles.panel}>
        <p className={formStyles.error}>{error || "Project not found."}</p>
        <div className={formStyles.actions}>
          <Link href="/projects" className={formStyles.button}>
            All projects
          </Link>
        </div>
      </div>
    );
  }

  const memberNames = form.members.map((m) => m.name).filter(Boolean);

  return (
    <div className={formStyles.wrap}>
      <form className={formStyles.panel} onSubmit={handleSave}>
        <div className={styles.topBar}>
          <div>
            <h1 className={formStyles.title}>Edit project</h1>
            <p className={formStyles.subtitle}>
              Update any field, then Save. Cancel restores the last saved
              version.
            </p>
          </div>
          <Link href="/dashboard" className={formStyles.button}>
            Dashboard
          </Link>
        </div>

        <div className={formStyles.fieldGrid}>
          <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
            <label className={formStyles.label} htmlFor="detail-name">
              Project name
            </label>
            <input
              id="detail-name"
              className={formStyles.input}
              value={form.name}
              onChange={(e) => updateForm({ name: e.target.value })}
              disabled={saving}
              required
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="detail-status">
              Status
            </label>
            <select
              id="detail-status"
              className={formStyles.select}
              value={form.status}
              onChange={(e) => updateForm({ status: e.target.value })}
              disabled={saving}
            >
              {PROJECT_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="detail-priority">
              Priority
            </label>
            <select
              id="detail-priority"
              className={formStyles.select}
              value={form.priority}
              onChange={(e) => updateForm({ priority: e.target.value })}
              disabled={saving}
            >
              {PRIORITIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="detail-due">
              Project due date
            </label>
            <input
              id="detail-due"
              className={formStyles.input}
              type="date"
              value={form.dueDate || ""}
              onChange={(e) => updateForm({ dueDate: e.target.value })}
              disabled={saving}
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="timeline-start">
              Start date
            </label>
            <input
              id="timeline-start"
              className={formStyles.input}
              type="date"
              value={form.timeline.startDate || ""}
              onChange={(e) => updateTimeline("startDate", e.target.value)}
              disabled={saving}
            />
          </div>

          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="timeline-end">
              End date
            </label>
            <input
              id="timeline-end"
              className={formStyles.input}
              type="date"
              value={form.timeline.endDate || ""}
              onChange={(e) => updateTimeline("endDate", e.target.value)}
              disabled={saving}
            />
          </div>

          <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
            <label className={formStyles.label}>Original client message</label>
            <textarea
              className={formStyles.textarea}
              style={{ minHeight: 100 }}
              value={form.clientMessage}
              readOnly
            />
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={formStyles.sectionTitle}>
            Team members ({form.members.length})
          </h2>
          {form.members.length === 0 ? (
            <p className={formStyles.hint}>
              No members yet. Add people below — they will appear on this
              project&apos;s dashboard card.
            </p>
          ) : (
            <div className={styles.memberList}>
              {form.members.map((member, index) => (
                <div className={styles.memberCard} key={`member-${index}`}>
                  <img
                    src={member.avatar || pickMemberAvatar(index)}
                    alt=""
                    width={42}
                    height={42}
                    className={styles.memberAvatar}
                  />
                  <div className={styles.memberMeta}>
                    <p className={styles.memberName}>{member.name}</p>
                    <p className={styles.memberRole}>{member.role || "Member"}</p>
                  </div>
                  <button
                    type="button"
                    className={`${formStyles.button} ${formStyles.buttonDanger}`}
                    onClick={() => removeListItem("members", index)}
                    disabled={saving}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={styles.addMember}>
            <div className={formStyles.fieldGrid}>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Name</label>
                <input
                  className={formStyles.input}
                  value={newMember.name}
                  onChange={(e) =>
                    setNewMember((m) => ({ ...m, name: e.target.value }))
                  }
                  disabled={saving}
                  placeholder="e.g. Alex Chen"
                />
              </div>
              <div className={formStyles.field}>
                <label className={formStyles.label}>Role</label>
                <input
                  className={formStyles.input}
                  value={newMember.role}
                  onChange={(e) =>
                    setNewMember((m) => ({ ...m, role: e.target.value }))
                  }
                  disabled={saving}
                  placeholder="e.g. Developer"
                />
              </div>
              <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                <label className={formStyles.label}>Avatar</label>
                <div className={styles.avatarPicker}>
                  {MEMBER_AVATARS.map((src) => (
                    <button
                      key={src}
                      type="button"
                      className={`${styles.avatarOption} ${
                        newMember.avatar === src ? styles.avatarOptionActive : ""
                      }`}
                      onClick={() => setNewMember((m) => ({ ...m, avatar: src }))}
                      disabled={saving}
                      aria-label={`Select avatar ${src}`}
                    >
                      <img src={src} alt="" width={36} height={36} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className={formStyles.rowActions}>
              <button
                type="button"
                className={formStyles.button}
                onClick={handleAddMember}
                disabled={saving}
              >
                Add member
              </button>
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={formStyles.sectionTitle}>
            Tasks ({form.tasks.length})
          </h2>
          <div className={formStyles.list}>
            {form.tasks.map((task, index) => (
              <div
                className={`${formStyles.card} ${styles.taskCard}`}
                key={task.id ?? `task-${index}`}
              >
                <div className={formStyles.cardHeader}>
                  <p className={formStyles.cardLabel}>Task {index + 1}</p>
                  <button
                    type="button"
                    className={`${styles.taskDelete} ${
                      deletingTaskId === task.id ? styles.taskDeleteBusy : ""
                    }`}
                    onClick={(event) => handleDeleteTask(index, event)}
                    disabled={saving || deletingTaskId !== null}
                    aria-label={`Delete task ${index + 1}`}
                    title="Delete task"
                  >
                    {deletingTaskId === task.id ? (
                      <span className={styles.taskDeleteSpinner} aria-hidden />
                    ) : (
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
                    )}
                  </button>
                </div>
                <div className={formStyles.fieldGrid}>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>Title</label>
                    <input
                      className={formStyles.input}
                      value={task.title}
                      onChange={(e) =>
                        updateListItem("tasks", index, "title", e.target.value)
                      }
                      disabled={saving}
                      required
                    />
                  </div>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>Description</label>
                    <textarea
                      className={formStyles.textarea}
                      style={{ minHeight: 80 }}
                      value={task.description}
                      onChange={(e) =>
                        updateListItem(
                          "tasks",
                          index,
                          "description",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Hours</label>
                    <input
                      className={formStyles.input}
                      type="number"
                      min="0"
                      step="0.5"
                      value={task.estimatedHours}
                      onChange={(e) =>
                        updateListItem(
                          "tasks",
                          index,
                          "estimatedHours",
                          Number(e.target.value) || 0,
                        )
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Priority</label>
                    <select
                      className={formStyles.select}
                      value={task.priority}
                      onChange={(e) =>
                        updateListItem(
                          "tasks",
                          index,
                          "priority",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    >
                      {PRIORITIES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Due date</label>
                    <input
                      className={formStyles.input}
                      type="date"
                      value={task.dueDate || ""}
                      onChange={(e) =>
                        updateListItem(
                          "tasks",
                          index,
                          "dueDate",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Status</label>
                    <select
                      className={formStyles.select}
                      value={task.status || "todo"}
                      onChange={(e) =>
                        updateListItem("tasks", index, "status", e.target.value)
                      }
                      disabled={saving}
                    >
                      {TASK_STATUSES.map((option) => (
                        <option key={option} value={option}>
                          {TASK_STATUS_LABELS[option] || option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>
                      Assigned team member
                    </label>
                    {memberNames.length > 0 ? (
                      <select
                        className={formStyles.select}
                        value={task.assignee || ""}
                        onChange={(e) =>
                          updateListItem(
                            "tasks",
                            index,
                            "assignee",
                            e.target.value,
                          )
                        }
                        disabled={saving}
                      >
                        <option value="">Unassigned</option>
                        {memberNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className={formStyles.input}
                        value={task.assignee || ""}
                        onChange={(e) =>
                          updateListItem(
                            "tasks",
                            index,
                            "assignee",
                            e.target.value,
                          )
                        }
                        placeholder="Add team members above, or type a name"
                        disabled={saving}
                      />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className={formStyles.rowActions}>
            <button
              type="button"
              className={formStyles.button}
              onClick={() => addListItem("tasks", EMPTY_TASK)}
              disabled={saving}
            >
              Add task
            </button>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={formStyles.sectionTitle}>Milestones</h2>
          <div className={formStyles.list}>
            {form.milestones.map((milestone, index) => (
              <div className={formStyles.card} key={`milestone-${index}`}>
                <div className={formStyles.cardHeader}>
                  <p className={formStyles.cardLabel}>Milestone {index + 1}</p>
                  <button
                    type="button"
                    className={`${formStyles.button} ${formStyles.buttonDanger}`}
                    onClick={() => removeListItem("milestones", index)}
                    disabled={saving}
                  >
                    Remove
                  </button>
                </div>
                <div className={formStyles.fieldGrid}>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>Title</label>
                    <input
                      className={formStyles.input}
                      value={milestone.title}
                      onChange={(e) =>
                        updateListItem(
                          "milestones",
                          index,
                          "title",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                      required
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Due date</label>
                    <input
                      className={formStyles.input}
                      type="date"
                      value={milestone.dueDate || ""}
                      onChange={(e) =>
                        updateListItem(
                          "milestones",
                          index,
                          "dueDate",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className={formStyles.rowActions}>
            <button
              type="button"
              className={formStyles.button}
              onClick={() => addListItem("milestones", EMPTY_MILESTONE)}
              disabled={saving}
            >
              Add milestone
            </button>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={formStyles.sectionTitle}>Risks</h2>
          <div className={formStyles.list}>
            {form.risks.map((entry, index) => (
              <div className={formStyles.card} key={`risk-${index}`}>
                <div className={formStyles.cardHeader}>
                  <p className={formStyles.cardLabel}>Risk {index + 1}</p>
                  <button
                    type="button"
                    className={`${formStyles.button} ${formStyles.buttonDanger}`}
                    onClick={() => removeListItem("risks", index)}
                    disabled={saving}
                  >
                    Remove
                  </button>
                </div>
                <div className={formStyles.fieldGrid}>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>Risk</label>
                    <input
                      className={formStyles.input}
                      value={entry.risk}
                      onChange={(e) =>
                        updateListItem("risks", index, "risk", e.target.value)
                      }
                      disabled={saving}
                      required
                    />
                  </div>
                  <div className={formStyles.field}>
                    <label className={formStyles.label}>Severity</label>
                    <select
                      className={formStyles.select}
                      value={entry.severity}
                      onChange={(e) =>
                        updateListItem(
                          "risks",
                          index,
                          "severity",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    >
                      {SEVERITIES.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
                    <label className={formStyles.label}>Mitigation</label>
                    <textarea
                      className={formStyles.textarea}
                      style={{ minHeight: 80 }}
                      value={entry.mitigation}
                      onChange={(e) =>
                        updateListItem(
                          "risks",
                          index,
                          "mitigation",
                          e.target.value,
                        )
                      }
                      disabled={saving}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className={formStyles.rowActions}>
            <button
              type="button"
              className={formStyles.button}
              onClick={() => addListItem("risks", EMPTY_RISK)}
              disabled={saving}
            >
              Add risk
            </button>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={formStyles.sectionTitle}>Estimate</h2>
          <div className={formStyles.fieldGrid}>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Total hours</label>
              <input
                className={formStyles.input}
                type="number"
                min="0"
                step="0.5"
                value={form.estimate.totalHours}
                onChange={(e) =>
                  updateEstimate("totalHours", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>Hourly rate</label>
              <input
                className={formStyles.input}
                type="number"
                min="0"
                value={form.estimate.hourlyRate}
                onChange={(e) =>
                  updateEstimate("hourlyRate", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>
            <div className={formStyles.field}>
              <label className={formStyles.label}>
                Total cost ({form.estimate.currency || "USD"})
              </label>
              <input
                className={formStyles.input}
                type="number"
                min="0"
                value={form.estimate.totalCost}
                onChange={(e) =>
                  updateEstimate("totalCost", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>
            <div className={`${formStyles.field} ${formStyles.fieldFull}`}>
              <label className={formStyles.label}>Estimate note</label>
              <textarea
                className={formStyles.textarea}
                style={{ minHeight: 80 }}
                value={form.estimate.note}
                onChange={(e) => updateEstimate("note", e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
        </div>

        {error ? <p className={formStyles.error}>{error}</p> : null}
        {success ? <p className={styles.success}>{success}</p> : null}

        <div className={formStyles.actions}>
          <button
            type="submit"
            className={`${formStyles.button} ${formStyles.buttonPrimary}`}
            disabled={saving}
          >
            {saving ? "Saving…" : "Save / Update"}
          </button>
          <button
            type="button"
            className={formStyles.button}
            onClick={handleCancel}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
