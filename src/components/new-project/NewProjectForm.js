"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PRIORITIES,
  PROJECT_STATUSES,
  SEVERITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from "@/lib/constants";
import styles from "./NewProjectForm.module.css";

const MIN_MESSAGE_LENGTH = 20;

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

function blankPlan() {
  return {
    name: "",
    priority: "Medium",
    status: "Planning",
    tasks: [],
    timeline: {
      startDate: "",
      endDate: "",
      durationDays: 0,
      description: "",
    },
    milestones: [],
    estimate: {
      totalHours: 0,
      hourlyRate: 0,
      totalCost: 0,
      currency: "USD",
      note: "",
    },
    riskAnalysis: [],
  };
}

function dateInputValue(value) {
  if (!value || typeof value !== "string") return "";
  return value.slice(0, 10);
}

function normalizeIncomingPlan(plan) {
  const source = plan && typeof plan === "object" ? plan : {};
  const estimate = source.estimate ?? {};
  const timeline = source.timeline ?? {};

  return {
    name: source.name ?? "",
    priority: source.priority ?? "Medium",
    status: source.status ?? "Planning",
    tasks: Array.isArray(source.tasks)
      ? source.tasks.map((task) => ({
          title: task?.title ?? "",
          description: task?.description ?? "",
          estimatedHours: Number(task?.estimatedHours) || 0,
          priority: task?.priority ?? "Medium",
          status: task?.status ?? "todo",
          dueDate: dateInputValue(task?.dueDate ?? ""),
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
    riskAnalysis: Array.isArray(source.riskAnalysis)
      ? source.riskAnalysis.map((entry) => ({
          risk: entry?.risk ?? "",
          severity: entry?.severity ?? "Medium",
          mitigation: entry?.mitigation ?? "",
        }))
      : [],
  };
}

function projectIdFromResponse(project) {
  if (!project || typeof project !== "object") return null;
  if (typeof project.id === "string" && project.id) return project.id;
  if (typeof project._id === "string" && project._id) return project._id;
  if (project._id != null) return String(project._id);
  return null;
}

async function readErrorMessage(response) {
  try {
    const data = await response.json();
    if (typeof data?.error === "string" && data.error.trim()) {
      return data.error;
    }
  } catch {
    // Fall through to status text.
  }
  return `Request failed (${response.status}).`;
}

export default function NewProjectForm() {
  const router = useRouter();
  const [clientMessage, setClientMessage] = useState("");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  function updatePlan(patch) {
    setPlan((current) => ({ ...(current ?? blankPlan()), ...patch }));
  }

  function updateTimeline(field, value) {
    setPlan((current) => {
      const next = current ?? blankPlan();
      return {
        ...next,
        timeline: { ...next.timeline, [field]: value },
      };
    });
  }

  function updateEstimate(field, value) {
    setPlan((current) => {
      const next = current ?? blankPlan();
      const estimate = { ...next.estimate, [field]: value };
      const hours = Number(estimate.totalHours) || 0;
      const rate = Number(estimate.hourlyRate) || 0;
      if (field === "totalHours" || field === "hourlyRate") {
        estimate.totalCost = Math.round(hours * rate * 100) / 100;
      }
      return { ...next, estimate };
    });
  }

  function updateListItem(listKey, index, field, value) {
    setPlan((current) => {
      const next = current ?? blankPlan();
      const list = [...(next[listKey] ?? [])];
      list[index] = { ...list[index], [field]: value };
      return { ...next, [listKey]: list };
    });
  }

  function removeListItem(listKey, index) {
    setPlan((current) => {
      const next = current ?? blankPlan();
      return {
        ...next,
        [listKey]: (next[listKey] ?? []).filter((_, i) => i !== index),
      };
    });
  }

  function addListItem(listKey, blank) {
    setPlan((current) => {
      const next = current ?? blankPlan();
      const list = [...(next[listKey] ?? [])];
      if (listKey === "milestones") {
        list.push({ ...blank, order: list.length + 1 });
      } else {
        list.push({ ...blank });
      }
      return { ...next, [listKey]: list };
    });
  }

  function handleCancel() {
    setPlan(null);
    setError("");
  }

  async function handleGenerate(event) {
    event.preventDefault();
    setError("");

    const trimmed = clientMessage.trim();
    if (trimmed.length < MIN_MESSAGE_LENGTH) {
      setError(
        `Paste at least ${MIN_MESSAGE_LENGTH} characters of the client message.`,
      );
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientMessage: trimmed }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response));
        return;
      }

      const data = await response.json();
      if (!data?.plan) {
        setError("The AI returned an empty plan. Please try again.");
        return;
      }

      setPlan(normalizeIncomingPlan(data.plan));
    } catch {
      setError("Network error while generating the plan. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (!plan) return;

    setError("");
    setSaving(true);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: plan.name,
          clientMessage: clientMessage.trim(),
          status: plan.status,
          priority: plan.priority,
          estimate: plan.estimate,
          timeline: plan.timeline,
          tasks: plan.tasks,
          milestones: plan.milestones,
          riskAnalysis: plan.riskAnalysis,
          dueDate: plan.timeline?.endDate || null,
        }),
      });

      if (!response.ok) {
        setError(await readErrorMessage(response));
        return;
      }

      const data = await response.json();
      const id = projectIdFromResponse(data?.project);
      if (id) {
        router.push(`/projects/${id}`);
      } else {
        router.push("/projects");
      }
      router.refresh();
    } catch {
      setError("Network error while saving the project. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <section className={styles.panel}>
        <div className={styles.header}>
          <h1 className={styles.title}>New project</h1>
          <p className={styles.subtitle}>
            Paste a client message, generate a structured plan, review and edit
            every field, then save when you are ready.
          </p>
        </div>

        <form onSubmit={handleGenerate}>
          <label className={styles.label} htmlFor="client-message">
            Client message
          </label>
          <textarea
            id="client-message"
            className={styles.textarea}
            value={clientMessage}
            onChange={(e) => setClientMessage(e.target.value)}
            placeholder="Paste the client's request here (scope, deadlines, budget notes…)"
            disabled={generating || saving}
            required
            minLength={MIN_MESSAGE_LENGTH}
          />
          <p className={styles.hint}>
            Minimum {MIN_MESSAGE_LENGTH} characters. Generation uses Gemini and
            does not save until you confirm below.
          </p>

          <div className={styles.actions}>
            <button
              type="submit"
              className={`${styles.button} ${styles.buttonPrimary}`}
              disabled={generating || saving}
            >
              {generating ? "Generating plan…" : "Generate Project Plan"}
            </button>
          </div>
        </form>

        {error && !plan ? <p className={styles.error}>{error}</p> : null}
      </section>

      {plan ? (
        <form className={styles.panel} onSubmit={handleSave}>
          <h2 className={styles.sectionTitle}>Review &amp; edit plan</h2>
          <p className={styles.hint} style={{ marginTop: -6, marginBottom: 16 }}>
            Showing all {plan.tasks.length} generated task
            {plan.tasks.length === 1 ? "" : "s"}. Edit anything below before
            saving.
          </p>

          <div className={styles.fieldGrid}>
            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="plan-name">
                Project name
              </label>
              <input
                id="plan-name"
                className={styles.input}
                value={plan.name}
                onChange={(e) => updatePlan({ name: e.target.value })}
                disabled={saving}
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="plan-status">
                Status
              </label>
              <select
                id="plan-status"
                className={styles.select}
                value={plan.status}
                onChange={(e) => updatePlan({ status: e.target.value })}
                disabled={saving}
              >
                {PROJECT_STATUSES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="plan-priority">
                Priority
              </label>
              <select
                id="plan-priority"
                className={styles.select}
                value={plan.priority}
                onChange={(e) => updatePlan({ priority: e.target.value })}
                disabled={saving}
              >
                {PRIORITIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="estimate-hours">
                Total hours
              </label>
              <input
                id="estimate-hours"
                className={styles.input}
                type="number"
                min="0"
                step="0.5"
                value={plan.estimate.totalHours}
                onChange={(e) =>
                  updateEstimate("totalHours", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="estimate-rate">
                Hourly rate
              </label>
              <input
                id="estimate-rate"
                className={styles.input}
                type="number"
                min="0"
                step="1"
                value={plan.estimate.hourlyRate}
                onChange={(e) =>
                  updateEstimate("hourlyRate", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="estimate-cost">
                Total cost ({plan.estimate.currency || "USD"})
              </label>
              <input
                id="estimate-cost"
                className={styles.input}
                type="number"
                min="0"
                step="1"
                value={plan.estimate.totalCost}
                onChange={(e) =>
                  updateEstimate("totalCost", Number(e.target.value) || 0)
                }
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="timeline-start">
                Start date
              </label>
              <input
                id="timeline-start"
                className={styles.input}
                type="date"
                value={plan.timeline.startDate || ""}
                onChange={(e) => updateTimeline("startDate", e.target.value)}
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="timeline-end">
                End date
              </label>
              <input
                id="timeline-end"
                className={styles.input}
                type="date"
                value={plan.timeline.endDate || ""}
                onChange={(e) => updateTimeline("endDate", e.target.value)}
                disabled={saving}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="timeline-description">
                Timeline notes
              </label>
              <textarea
                id="timeline-description"
                className={styles.textarea}
                style={{ minHeight: 90 }}
                value={plan.timeline.description}
                onChange={(e) =>
                  updateTimeline("description", e.target.value)
                }
                disabled={saving}
              />
            </div>

            <div className={`${styles.field} ${styles.fieldFull}`}>
              <label className={styles.label} htmlFor="estimate-note">
                Estimate note
              </label>
              <textarea
                id="estimate-note"
                className={styles.textarea}
                style={{ minHeight: 90 }}
                value={plan.estimate.note}
                onChange={(e) => updateEstimate("note", e.target.value)}
                disabled={saving}
              />
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <h2 className={styles.sectionTitle}>
              Tasks ({plan.tasks.length})
            </h2>
            <div className={styles.list}>
              {plan.tasks.map((task, index) => (
                <div className={styles.card} key={`task-${index}`}>
                  <div className={styles.cardHeader}>
                    <p className={styles.cardLabel}>Task {index + 1}</p>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonDanger}`}
                      onClick={() => removeListItem("tasks", index)}
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                  <div className={styles.fieldGrid}>
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>Title</label>
                      <input
                        className={styles.input}
                        value={task.title}
                        onChange={(e) =>
                          updateListItem("tasks", index, "title", e.target.value)
                        }
                        disabled={saving}
                        required
                      />
                    </div>
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>Description</label>
                      <textarea
                        className={styles.textarea}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Hours</label>
                      <input
                        className={styles.input}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Priority</label>
                      <select
                        className={styles.select}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Due date</label>
                      <input
                        className={styles.input}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Status</label>
                      <select
                        className={styles.select}
                        value={task.status || "todo"}
                        onChange={(e) =>
                          updateListItem(
                            "tasks",
                            index,
                            "status",
                            e.target.value,
                          )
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
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>
                        Assigned team member
                      </label>
                      <input
                        className={styles.input}
                        value={task.assignee || ""}
                        onChange={(e) =>
                          updateListItem(
                            "tasks",
                            index,
                            "assignee",
                            e.target.value,
                          )
                        }
                        placeholder="Optional — add members after saving, or type a name"
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.button}
                onClick={() => addListItem("tasks", EMPTY_TASK)}
                disabled={saving}
              >
                Add task
              </button>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <h2 className={styles.sectionTitle}>Milestones</h2>
            <div className={styles.list}>
              {plan.milestones.map((milestone, index) => (
                <div className={styles.card} key={`milestone-${index}`}>
                  <div className={styles.cardHeader}>
                    <p className={styles.cardLabel}>Milestone {index + 1}</p>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonDanger}`}
                      onClick={() => removeListItem("milestones", index)}
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                  <div className={styles.fieldGrid}>
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>Title</label>
                      <input
                        className={styles.input}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Due date</label>
                      <input
                        className={styles.input}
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
                    <div className={styles.field}>
                      <label className={styles.label}>Order</label>
                      <input
                        className={styles.input}
                        type="number"
                        min="1"
                        value={milestone.order}
                        onChange={(e) =>
                          updateListItem(
                            "milestones",
                            index,
                            "order",
                            Number(e.target.value) || index + 1,
                          )
                        }
                        disabled={saving}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.button}
                onClick={() => addListItem("milestones", EMPTY_MILESTONE)}
                disabled={saving}
              >
                Add milestone
              </button>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <h2 className={styles.sectionTitle}>Risks</h2>
            <div className={styles.list}>
              {plan.riskAnalysis.map((entry, index) => (
                <div className={styles.card} key={`risk-${index}`}>
                  <div className={styles.cardHeader}>
                    <p className={styles.cardLabel}>Risk {index + 1}</p>
                    <button
                      type="button"
                      className={`${styles.button} ${styles.buttonDanger}`}
                      onClick={() => removeListItem("riskAnalysis", index)}
                      disabled={saving}
                    >
                      Remove
                    </button>
                  </div>
                  <div className={styles.fieldGrid}>
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>Risk</label>
                      <input
                        className={styles.input}
                        value={entry.risk}
                        onChange={(e) =>
                          updateListItem(
                            "riskAnalysis",
                            index,
                            "risk",
                            e.target.value,
                          )
                        }
                        disabled={saving}
                        required
                      />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label}>Severity</label>
                      <select
                        className={styles.select}
                        value={entry.severity}
                        onChange={(e) =>
                          updateListItem(
                            "riskAnalysis",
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
                    <div className={`${styles.field} ${styles.fieldFull}`}>
                      <label className={styles.label}>Mitigation</label>
                      <textarea
                        className={styles.textarea}
                        style={{ minHeight: 80 }}
                        value={entry.mitigation}
                        onChange={(e) =>
                          updateListItem(
                            "riskAnalysis",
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
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.button}
                onClick={() => addListItem("riskAnalysis", EMPTY_RISK)}
                disabled={saving}
              >
                Add risk
              </button>
            </div>
          </div>

          {error ? <p className={styles.error}>{error}</p> : null}

          <div className={styles.actions}>
            <button
              type="submit"
              className={`${styles.button} ${styles.buttonPrimary}`}
              disabled={saving || generating}
            >
              {saving ? "Saving…" : "Save project"}
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={handleCancel}
              disabled={saving || generating}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
