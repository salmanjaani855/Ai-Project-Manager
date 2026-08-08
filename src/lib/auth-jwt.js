import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "apm_token";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getJwtSecretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set.");
  }
  return new TextEncoder().encode(secret);
}

/** Sign a JWT for the given user fields. Payload uses `sub` as the user id. */
export async function signToken(payload) {
  const { id, name, email } = payload;
  return new SignJWT({ name, email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecretKey());
}

/**
 * Verify a JWT string. Returns `{ user: { id, name, email } }` or `null`.
 * Safe on Edge (proxy) and Node (Route Handlers / Server Components).
 */
export async function verifyToken(token) {
  if (!token || !process.env.JWT_SECRET) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    const id = payload.sub;
    if (!id || typeof payload.email !== "string") return null;

    return {
      user: {
        id: String(id),
        name: typeof payload.name === "string" ? payload.name : "",
        email: payload.email,
      },
    };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}
