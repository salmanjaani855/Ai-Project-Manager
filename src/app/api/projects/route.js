import { connectToDatabase } from "@/lib/mongodb";
import Project from "@/models/Project";
import {
  errorResponse,
  jsonResponse,
  readJsonBody,
  requireSession,
  unauthorized,
} from "@/lib/api";
import { PROJECT_STATUSES } from "@/lib/constants";
import { computeProgress } from "@/lib/progress";
import { buildProjectPayload } from "@/lib/project-payload";

export const dynamic = "force-dynamic";

const LIST_FIELDS =
  "name status priority dueDate createdAt updatedAt estimate timeline tasks members milestones";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toListItem(project) {
  return {
    id: String(project._id),
    name: project.name,
    status: project.status,
    priority: project.priority,
    dueDate: project.dueDate,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    estimate: project.estimate,
    timeline: project.timeline,
    taskCount: project.tasks?.length ?? 0,
    completedTasks:
      project.tasks?.filter((task) => task.status === "done").length ?? 0,
    progress: computeProgress(project.tasks),
    members: (project.members ?? []).map((member) => ({
      id: member._id != null ? String(member._id) : undefined,
      name: member.name,
      role: member.role || "",
      avatar: member.avatar || "",
    })),
    milestones: (project.milestones ?? []).map((milestone) => ({
      id: milestone._id != null ? String(milestone._id) : undefined,
      title: milestone.title,
      dueDate: milestone.dueDate,
      order: milestone.order,
    })),
  };
}

export async function GET(request) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status")?.trim();

  const query = { owner: session.user.id };
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    query.$or = [{ name: pattern }, { clientMessage: pattern }];
  }
  if (status && PROJECT_STATUSES.includes(status)) {
    query.status = status;
  }

  try {
    await connectToDatabase();
    const projects = await Project.find(query)
      .select(LIST_FIELDS)
      .sort({ createdAt: -1 })
      .lean();

    return jsonResponse({ projects: projects.map(toListItem) });
  } catch (err) {
    console.error("[api/projects GET]", err);
    return errorResponse("Could not load your projects. Please try again.", 500);
  }
}

export async function POST(request) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const { data, error } = buildProjectPayload(body, session.user.id);
  if (error) return errorResponse(error, 400);

  try {
    await connectToDatabase();
    const project = await Project.create(data);
    return jsonResponse({ project: project.toJSON() }, 201);
  } catch (err) {
    if (err?.name === "ValidationError") {
      return errorResponse(err.message, 400);
    }
    console.error("[api/projects POST]", err);
    return errorResponse("Could not save the project. Please try again.", 500);
  }
}
