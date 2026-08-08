import { connectToDatabase } from "@/lib/mongodb";
import Project from "@/models/Project";
import {
  errorResponse,
  jsonResponse,
  requireSession,
  unauthorized,
} from "@/lib/api";
import { buildActivityEvents } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorized();

  try {
    await connectToDatabase();
    const projects = await Project.find({ owner: session.user.id })
      .select("name createdAt updatedAt tasks")
      .lean();

    return jsonResponse({ activities: buildActivityEvents(projects) });
  } catch (err) {
    console.error("[api/activities]", err);
    return errorResponse("Could not load activities. Please try again.", 500);
  }
}
