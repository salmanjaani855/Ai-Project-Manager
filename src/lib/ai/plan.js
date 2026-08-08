import {
  DEFAULT_PRIORITY,
  PRIORITIES,
  SEVERITIES,
  TASK_STATUSES,
  clampEnum,
} from "@/lib/constants";
import { toNumber, toTrimmedString } from "@/lib/validation";

const FENCE_PATTERN = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i;

const DEFAULT_ESTIMATE_NOTE =
  "This is an AI-generated estimate based on typical freelance rates. Confirm final pricing with the client before quoting.";

/**
 * Models occasionally wrap JSON in markdown fences despite the prompt, so the
 * fence is stripped before parsing. Throws on unrecoverable output.
 */
export function parsePlanJson(rawContent) {
  const text = typeof rawContent === "string" ? rawContent.trim() : "";
  if (!text) throw new Error("Empty AI response");

  const unfenced = text.match(FENCE_PATTERN)?.[1] ?? text;

  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("AI response is not JSON");
    return JSON.parse(unfenced.slice(start, end + 1));
  }
}

function normalizeTask(task) {
  return {
    title: toTrimmedString(task?.title, "Untitled task"),
    description: toTrimmedString(task?.description),
    estimatedHours: Math.max(0, toNumber(task?.estimatedHours, 0)),
    priority: clampEnum(task?.priority, PRIORITIES, DEFAULT_PRIORITY),
    status: clampEnum(task?.status, TASK_STATUSES, "todo"),
    dueDate: toTrimmedString(task?.dueDate, null),
    assignee: toTrimmedString(task?.assignee),
  };
}

function normalizeMilestone(milestone, index) {
  return {
    title: toTrimmedString(milestone?.title, `Milestone ${index + 1}`),
    dueDate: toTrimmedString(milestone?.dueDate, null),
    order: toNumber(milestone?.order, index + 1),
  };
}

function normalizeRisk(risk) {
  return {
    risk: toTrimmedString(risk?.risk, "Unspecified risk"),
    severity: clampEnum(risk?.severity, SEVERITIES, DEFAULT_PRIORITY),
    mitigation: toTrimmedString(risk?.mitigation),
  };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

/** Coerces whatever the model returned into the exact contract the UI expects. */
export function normalizePlan(raw) {
  const source = raw && typeof raw === "object" ? raw : {};

  const tasks = asArray(source.tasks).map(normalizeTask);
  const summedHours = tasks.reduce((total, task) => total + task.estimatedHours, 0);

  const estimateSource = source.estimate ?? {};
  const totalHours = toNumber(estimateSource.totalHours, summedHours) || summedHours;
  const hourlyRate = Math.max(0, toNumber(estimateSource.hourlyRate, 0));
  const totalCost =
    toNumber(estimateSource.totalCost, totalHours * hourlyRate) ||
    totalHours * hourlyRate;

  const timelineSource = source.timeline ?? {};

  return {
    name: toTrimmedString(source.name, "Untitled project"),
    tasks,
    timeline: {
      startDate: toTrimmedString(timelineSource.startDate, null),
      endDate: toTrimmedString(timelineSource.endDate, null),
      durationDays: Math.max(0, toNumber(timelineSource.durationDays, 0)),
      description: toTrimmedString(timelineSource.description),
    },
    milestones: asArray(source.milestones).map(normalizeMilestone),
    estimate: {
      totalHours: Math.max(0, totalHours),
      hourlyRate,
      totalCost: Math.max(0, Math.round(totalCost * 100) / 100),
      currency: toTrimmedString(estimateSource.currency, "USD").toUpperCase(),
      note: toTrimmedString(estimateSource.note, DEFAULT_ESTIMATE_NOTE),
    },
    priority: clampEnum(source.priority, PRIORITIES, DEFAULT_PRIORITY),
    riskAnalysis: asArray(source.riskAnalysis).map(normalizeRisk),
  };
}
