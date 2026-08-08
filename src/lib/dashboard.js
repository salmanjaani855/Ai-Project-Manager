import { PRIORITIES, PROJECT_STATUSES } from "@/lib/constants";
import { computeProgress } from "@/lib/progress";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const SUMMARY_LIMIT = 5;
export const ACTIVITY_LIMIT = 5;
export const MILESTONE_LIMIT = 5;
export const MONTHS_IN_SERIES = 6;

function toMemberSummary(member) {
  return {
    id: member._id != null ? String(member._id) : undefined,
    name: member.name,
    role: member.role || "",
    avatar: member.avatar || "",
  };
}

function toSummary(project) {
  const tasks = project.tasks ?? [];
  return {
    id: String(project._id),
    name: project.name,
    status: project.status,
    priority: project.priority,
    progress: computeProgress(tasks),
    taskCount: tasks.length,
    completedTasks: tasks.filter((task) => task.status === "done").length,
    dueDate: project.dueDate ?? null,
    createdAt: project.createdAt,
    members: (project.members ?? []).map(toMemberSummary),
  };
}

function countsByStatus(projects) {
  const counts = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0]));
  for (const project of projects) {
    if (counts[project.status] !== undefined) counts[project.status] += 1;
  }
  return counts;
}

function riskBreakdown(projects) {
  const counts = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
  for (const project of projects) {
    for (const risk of project.risks ?? []) {
      if (counts[risk.severity] !== undefined) counts[risk.severity] += 1;
    }
  }
  return counts;
}

/** Trailing `MONTHS_IN_SERIES` months of project-creation counts, oldest first. */
function monthlySeries(projects, now) {
  const buckets = [];
  const index = new Map();

  for (let offset = MONTHS_IN_SERIES - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const bucket = { month: key, label: MONTH_LABELS[date.getMonth()], count: 0 };
    index.set(key, bucket);
    buckets.push(bucket);
  }

  for (const project of projects) {
    const created = project.createdAt ? new Date(project.createdAt) : null;
    if (!created || Number.isNaN(created.getTime())) continue;
    const key = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, "0")}`;
    const bucket = index.get(key);
    if (bucket) bucket.count += 1;
  }

  return buckets;
}

/** Full activity feed derived from project create/update events. */
export function buildActivityEvents(projects) {
  const events = [];

  for (const project of projects) {
    events.push({
      id: `${project._id}-created`,
      type: "project-created",
      message: `Created project "${project.name}"`,
      projectId: String(project._id),
      projectName: project.name,
      timestamp: project.createdAt,
    });

    const updated = project.updatedAt ? new Date(project.updatedAt) : null;
    const created = project.createdAt ? new Date(project.createdAt) : null;
    if (updated && created && updated.getTime() - created.getTime() > 1000) {
      const done = (project.tasks ?? []).filter((t) => t.status === "done").length;
      events.push({
        id: `${project._id}-updated`,
        type: "project-updated",
        message: `Updated "${project.name}" (${done}/${project.tasks?.length ?? 0} tasks done)`,
        projectId: String(project._id),
        projectName: project.name,
        timestamp: project.updatedAt,
      });
    }
  }

  return events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function recentActivity(projects, limit = ACTIVITY_LIMIT) {
  return buildActivityEvents(projects).slice(0, limit);
}

/** All upcoming milestones from today onward. */
export function buildUpcomingMilestones(projects, now) {
  const items = [];

  for (const project of projects) {
    for (const milestone of project.milestones ?? []) {
      if (!milestone.dueDate) continue;
      const due = new Date(milestone.dueDate);
      if (Number.isNaN(due.getTime()) || due < now) continue;
      items.push({
        id: String(milestone._id ?? `${project._id}-${milestone.title}-${milestone.dueDate}`),
        projectId: String(project._id),
        projectName: project.name,
        title: milestone.title,
        dueDate: milestone.dueDate,
        order: milestone.order,
      });
    }
  }

  return items.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
}

function upcomingMilestones(projects, now, limit = MILESTONE_LIMIT) {
  return buildUpcomingMilestones(projects, now).slice(0, limit);
}

/**
 * Everything the dashboard renders, derived from one read of the user's
 * projects. Freelancer-scale volumes make a single pass cheaper and simpler
 * than several aggregation pipelines.
 */
export function buildDashboard(projects, now = new Date()) {
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );

  const sortedByRecency = [...projects].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );

  return {
    counts: {
      total: projects.length,
      byStatus: countsByStatus(projects),
      totalTasks: projects.reduce((sum, p) => sum + (p.tasks?.length ?? 0), 0),
      completedTasks: projects.reduce(
        (sum, p) => sum + (p.tasks ?? []).filter((t) => t.status === "done").length,
        0,
      ),
    },
    summaryProjects: sortedByRecency.slice(0, SUMMARY_LIMIT).map(toSummary),
    riskBreakdown: riskBreakdown(projects),
    monthlySeries: monthlySeries(projects, now),
    recentActivity: recentActivity(projects),
    upcomingMilestones: upcomingMilestones(projects, startOfToday),
  };
}
