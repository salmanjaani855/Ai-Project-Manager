import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { hashPassword, verifyPassword } from "@/lib/auth";
import {
  errorResponse,
  jsonResponse,
  readJsonBody,
  requireSession,
  unauthorized,
} from "@/lib/api";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation";

export async function POST(request) {
  const session = await requireSession();
  if (!session) return unauthorized();

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const { currentPassword, newPassword } = body;
  if (typeof currentPassword !== "string" || !currentPassword) {
    return errorResponse("Your current password is required.", 400);
  }
  if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
    return errorResponse(
      `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      400,
    );
  }
  if (currentPassword === newPassword) {
    return errorResponse("New password must be different.", 400);
  }

  try {
    await connectToDatabase();

    const user = await User.findById(session.user.id).select("+password");
    if (!user) return errorResponse("Account no longer exists.", 404);

    const valid = await verifyPassword(currentPassword, user.password);
    if (!valid) return errorResponse("Current password is incorrect.", 403);

    user.password = await hashPassword(newPassword);
    await user.save();

    return jsonResponse({ ok: true });
  } catch (err) {
    console.error("[api/auth/change-password]", err);
    return errorResponse("Could not update the password. Please try again.", 500);
  }
}
