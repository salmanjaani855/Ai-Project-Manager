import {
  connectToDatabase,
  isMongoUnavailableError,
} from "@/lib/mongodb";
import User from "@/models/User";
import { hashPassword, setSessionCookie, signToken } from "@/lib/auth";
import { errorResponse, jsonResponse, readJsonBody } from "@/lib/api";
import { validateCredentials } from "@/lib/validation";

export async function POST(request) {
  const body = await readJsonBody(request);
  if (!body) return errorResponse("Request body must be valid JSON.", 400);

  const validationError = validateCredentials(body);
  if (validationError) return errorResponse(validationError, 400);

  if (!process.env.JWT_SECRET) {
    return errorResponse(
      "JWT_SECRET is not set. Add it to .env.local and restart the dev server.",
      503,
    );
  }

  const name = body.name.trim();
  const email = body.email.trim().toLowerCase();

  try {
    await connectToDatabase();

    const existing = await User.exists({ email });
    if (existing) {
      return errorResponse("An account with that email already exists.", 409);
    }

    const password = await hashPassword(body.password);
    const user = await User.create({ name, email, password });

    const sessionUser = {
      id: String(user._id),
      name: user.name,
      email: user.email,
    };

    const token = await signToken(sessionUser);
    await setSessionCookie(token);

    return jsonResponse(
      {
        user: {
          ...sessionUser,
          createdAt: user.createdAt,
        },
      },
      201,
    );
  } catch (err) {
    // Duplicate key can still surface if two signups race past the exists check.
    if (err?.code === 11000) {
      return errorResponse("An account with that email already exists.", 409);
    }
    if (isMongoUnavailableError(err)) {
      console.error("[api/auth/signup]", err.message);
      return errorResponse(err.message, 503);
    }
    console.error("[api/auth/signup]", err);
    return errorResponse("Could not create the account. Please try again.", 500);
  }
}
