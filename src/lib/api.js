import mongoose from "mongoose";
import { requireSession as requireAuthSession } from "@/lib/auth";

export function jsonResponse(data, status = 200) {
  return Response.json(data, { status });
}

/** Every failure in this API answers with `{ error: "message" }`. */
export function errorResponse(message, status = 400) {
  return Response.json({ error: message }, { status });
}

export function unauthorized() {
  return errorResponse("You must be signed in to do that.", 401);
}

export function notFound(message = "Not found.") {
  return errorResponse(message, 404);
}

/** Returns `{ user }` when signed in, otherwise `null`. */
export async function requireSession() {
  return requireAuthSession();
}

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

/** Parses a JSON body without throwing on malformed or empty payloads. */
export async function readJsonBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}
