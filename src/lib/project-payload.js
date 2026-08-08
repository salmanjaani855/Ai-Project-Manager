import {
  DEFAULT_PRIORITY,
  DEFAULT_PROJECT_STATUS,
  PRIORITIES,
  PROJECT_STATUSES,
  SEVERITIES,
  TASK_STATUSES,
  clampEnum,
} from "@/lib/constants";
import { pickMemberAvatar } from "@/lib/avatars";
import { toDateOrNull, toNumber, toTrimmedString } from "@/lib/validation";

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function normalizeTasks(tasks) {
  return asArray(tasks).map((task) => ({
    title: toTrimmedString(task?.title, "Untitled task"),
    description: toTrimmedString(task?.description),
    estimatedHours: Math.max(0, toNumber(task?.estimatedHours, 0)),
    priority: clampEnum(task?.priority, PRIORITIES, DEFAULT_PRIORITY),
    status: clampEnum(task?.status, TASK_STATUSES, "todo"),
    dueDate: toDateOrNull(task?.dueDate),
    assignee: toTrimmedString(task?.assignee),
  }));
}

export function normalizeMilestones(milestones) {
  return asArray(milestones).map((milestone, index) => ({
    title: toTrimmedString(milestone?.title, `Milestone ${index + 1}`),
    dueDate: toDateOrNull(milestone?.dueDate),
    order: toNumber(milestone?.order, index + 1),
  }));
}

export function normalizeRisks(risks) {
  return asArray(risks).map((entry) => ({
    risk: toTrimmedString(entry?.risk, "Unspecified risk"),
    severity: clampEnum(entry?.severity, SEVERITIES, DEFAULT_PRIORITY),
    mitigation: toTrimmedString(entry?.mitigation),
  }));
}

export function normalizeMembers(members) {
  return asArray(members)
    .map((member, index) => {
      const name = toTrimmedString(member?.name);
      if (!name) return null;
      return {
        name,
        role: toTrimmedString(member?.role),
        avatar: toTrimmedString(member?.avatar, pickMemberAvatar(index)),
      };
    })
    .filter(Boolean);
}

export function normalizeTimeline(timeline) {
  return {
    startDate: toDateOrNull(timeline?.startDate),
    endDate: toDateOrNull(timeline?.endDate),
    durationDays: Math.max(0, toNumber(timeline?.durationDays, 0)),
    description: toTrimmedString(timeline?.description),
  };
}

export function normalizeEstimate(estimate) {
  return {
    totalHours: Math.max(0, toNumber(estimate?.totalHours, 0)),
    hourlyRate: Math.max(0, toNumber(estimate?.hourlyRate, 0)),
    totalCost: Math.max(0, toNumber(estimate?.totalCost, 0)),
    currency: toTrimmedString(estimate?.currency, "USD").toUpperCase(),
    note: toTrimmedString(estimate?.note),
  };
}

/**
 * Builds a Project document from a reviewed AI plan.
 * Accepts `risks` or the generator's `riskAnalysis` key.
 * @returns {{ error: string }|{ data: object }}
 */
export function buildProjectPayload(body, ownerId) {
  const name = toTrimmedString(body?.name);
  if (!name) return { error: "Project name is required." };

  const clientMessage = toTrimmedString(body?.clientMessage);
  if (!clientMessage) return { error: "The original client message is required." };

  return {
    data: {
      owner: ownerId,
      name,
      clientMessage,
      status: clampEnum(body?.status, PROJECT_STATUSES, DEFAULT_PROJECT_STATUS),
      priority: clampEnum(body?.priority, PRIORITIES, DEFAULT_PRIORITY),
      estimate: normalizeEstimate(body?.estimate),
      timeline: normalizeTimeline(body?.timeline),
      tasks: normalizeTasks(body?.tasks),
      milestones: normalizeMilestones(body?.milestones),
      risks: normalizeRisks(body?.risks ?? body?.riskAnalysis),
      members: normalizeMembers(body?.members),
      dueDate:
        toDateOrNull(body?.dueDate) ?? toDateOrNull(body?.timeline?.endDate),
    },
  };
}

/** Whitelisted subset of fields a PATCH is allowed to change. */
export function buildProjectUpdate(body) {
  const update = {};

  if (body?.name !== undefined) {
    const name = toTrimmedString(body.name);
    if (!name) return { error: "Project name cannot be empty." };
    update.name = name;
  }
  if (body?.status !== undefined) {
    update.status = clampEnum(body.status, PROJECT_STATUSES, DEFAULT_PROJECT_STATUS);
  }
  if (body?.priority !== undefined) {
    update.priority = clampEnum(body.priority, PRIORITIES, DEFAULT_PRIORITY);
  }
  if (body?.dueDate !== undefined) update.dueDate = toDateOrNull(body.dueDate);
  if (body?.estimate !== undefined) update.estimate = normalizeEstimate(body.estimate);
  if (body?.timeline !== undefined) update.timeline = normalizeTimeline(body.timeline);
  if (body?.tasks !== undefined) update.tasks = normalizeTasks(body.tasks);
  if (body?.milestones !== undefined) {
    update.milestones = normalizeMilestones(body.milestones);
  }
  if (body?.risks !== undefined || body?.riskAnalysis !== undefined) {
    update.risks = normalizeRisks(body.risks ?? body.riskAnalysis);
  }
  if (body?.members !== undefined) {
    update.members = normalizeMembers(body.members);
  }

  return { data: update };
}
