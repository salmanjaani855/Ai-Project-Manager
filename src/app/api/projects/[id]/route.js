import { connectToDatabase } from "@/lib/mongodb";
import Project from "@/models/Project";
import {
  errorResponse,
  isValidObjectId,
  jsonResponse,
  notFound,
  readJsonBody,
  requireSession,
  unauthorized,
} from "@/lib/api";
import { TASK_STATUSES } from "@/lib/constants";
import { buildProjectUpdate } from "@/lib/project-payload";

export const dynamic = "force-dynamic";

const NOT_FOUND_MESSAGE = "Project not found.";

/**
 * Every query is scoped by `owner` so one user can never touch another's
 * project — a wrong owner is reported as 404, not 403.
 */
function ownerScope(id, session) {
  return { _id: id, owner: session.user.id };
}

export async function GET(_request, context) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  if (!isValidObjectId(id)) return notFound(NOT_FOUND_MESSAGE);

  try {
    await connectToDatabase();
    const project = await Project.findOne(ownerScope(id, session));
    if (!project) return notFound(NOT_FOUND_MESSAGE);
    return jsonResponse({ project: project.toJSON() });
  } catch (err) {
    console.error("[api/projects/:id GET]", err);
    return errorResponse("Could not load the project. Please try again.", 500);
  }
}

export async function PATCH(request, context) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  if (!isValidObjectId(id)) return notFound(NOT_FOUND_MESSAGE);

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const { data, error } = buildProjectUpdate(body);
  if (error) return errorResponse(error, 400);

  const taskUpdate = body.taskUpdate;
  if (taskUpdate !== undefined) {
    if (!isValidObjectId(taskUpdate?.taskId)) {
      return errorResponse("taskUpdate.taskId must be a valid id.", 400);
    }
    if (!TASK_STATUSES.includes(taskUpdate?.status)) {
      return errorResponse(
        `taskUpdate.status must be one of: ${TASK_STATUSES.join(", ")}.`,
        400,
      );
    }
  }

  const removeTaskId = body.removeTaskId;
  if (removeTaskId !== undefined && !isValidObjectId(removeTaskId)) {
    return errorResponse("removeTaskId must be a valid id.", 400);
  }

  if (Object.keys(data).length === 0 && !taskUpdate && !removeTaskId) {
    return errorResponse("Nothing to update.", 400);
  }

  try {
    await connectToDatabase();
    const project = await Project.findOne(ownerScope(id, session));
    if (!project) return notFound(NOT_FOUND_MESSAGE);

    Object.assign(project, data);

    if (taskUpdate) {
      const task = project.tasks.id(taskUpdate.taskId);
      if (!task) return notFound("Task not found on this project.");
      task.status = taskUpdate.status;
    }

    if (removeTaskId) {
      const task = project.tasks.id(removeTaskId);
      if (!task) return notFound("Task not found on this project.");
      task.deleteOne();
    }

    await project.save();
    return jsonResponse({
      project: project.toJSON(),
      ...(removeTaskId ? { removedTaskId: removeTaskId } : {}),
    });
  } catch (err) {
    if (err?.name === "ValidationError") {
      return errorResponse(err.message, 400);
    }
    console.error("[api/projects/:id PATCH]", err);
    return errorResponse("Could not update the project. Please try again.", 500);
  }
}

export async function DELETE(_request, context) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  if (!isValidObjectId(id)) return notFound(NOT_FOUND_MESSAGE);

  try {
    await connectToDatabase();
    const deleted = await Project.findOneAndDelete(ownerScope(id, session));
    if (!deleted) return notFound(NOT_FOUND_MESSAGE);
    return jsonResponse({ ok: true, id });
  } catch (err) {
    console.error("[api/projects/:id DELETE]", err);
    return errorResponse("Could not delete the project. Please try again.", 500);
  }
}
