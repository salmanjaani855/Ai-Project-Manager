import {
  connectToDatabase,
  isMongoUnavailableError,
} from "@/lib/mongodb";
import User from "@/models/User";
import { setSessionCookie, signToken, verifyPassword } from "@/lib/auth";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/api";
import { isValidEmail } from "@/lib/validation";

export async function POST(request) {
  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return errorResponse("Invalid email or password.", 401);
  }

  if (!process.env.JWT_SECRET) {
    return errorResponse(
      "JWT_SECRET is not set. Add it to .env.local and restart the dev server.",
      503,
    );
  }

  try {
    await connectToDatabase();

    const user = await User.findOne({ email }).select("+password").lean();
    if (!user?.password) {
      return errorResponse("Invalid email or password.", 401);
    }

    const valid = await verifyPassword(password, user.password);
    if (!valid) {
      return errorResponse("Invalid email or password.", 401);
    }

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
    };

    const token = await signToken(sessionUser);
    await setSessionCookie(token);

    return jsonResponse({ user: sessionUser });
  } catch (err) {
    if (isMongoUnavailableError(err)) {
      console.error("[api/auth/login]", err.message);
      return errorResponse(err.message, 503);
    }
    console.error("[api/auth/login]", err);
    return errorResponse("Could not sign in. Please try again.", 500);
  }
}
