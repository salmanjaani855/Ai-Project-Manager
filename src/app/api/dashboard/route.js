import { connectToDatabase } from "@/lib/mongodb";
import Project from "@/models/Project";
import {
  errorResponse,
  jsonResponse,
  requireSession,
  unauthorized,
} from "@/lib/api";
import { buildDashboard } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorized();

  try {
    await connectToDatabase();
    const projects = await Project.find({ owner: session.user.id })
      .select(
        "name status priority dueDate createdAt updatedAt tasks milestones risks members",
      )
      .lean();

    return jsonResponse(buildDashboard(projects));
  } catch (err) {
    console.error("[api/dashboard]", err);
    return errorResponse("Could not load the dashboard. Please try again.", 500);
  }
}
