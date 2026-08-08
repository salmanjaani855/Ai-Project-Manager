import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  COOKIE_NAME,
  sessionCookieOptions,
  verifyToken,
} from "@/lib/auth-jwt";

export {
  COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signToken,
  verifyToken,
  sessionCookieOptions,
} from "@/lib/auth-jwt";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/** Set the httpOnly session cookie from a Route Handler or Server Action. */
export async function setSessionCookie(token) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, sessionCookieOptions());
}

/** Clear the session cookie. */
export async function clearSessionCookie() {
  const store = await cookies();
  store.set(COOKIE_NAME, "", sessionCookieOptions(0));
}

/** Read + verify the session cookie. Returns `{ user }` or `null`. */
export async function getSession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

/** Same as getSession — callers treat a missing session as unauthorized. */
export async function requireSession() {
  return getSession();
}
