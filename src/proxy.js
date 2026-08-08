import { NextResponse } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/auth-jwt";

/**
 * Next.js 16 uses the `proxy` file convention (formerly middleware).
 * Verifies the custom JWT cookie and guards app routes.
 */
const AUTH_PAGES = ["/login", "/signup"];

let missingSecretWarned = false;

function redirectToLogin(request) {
  const url = new URL("/login", request.url);
  url.searchParams.set(
    "callbackUrl",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );
  return NextResponse.redirect(url);
}

async function getSessionFromRequest(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (!process.env.JWT_SECRET) {
    if (!missingSecretWarned) {
      missingSecretWarned = true;
      console.error(
        "[proxy] JWT_SECRET is not set. Add it to .env.local — every protected route will redirect to /login until you do.",
      );
    }
    return isAuthPage ? NextResponse.next() : redirectToLogin(request);
  }

  const session = await getSessionFromRequest(request);

  if (isAuthPage) {
    return session
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }

  if (!session) {
    return redirectToLogin(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/dashboard",
    "/dashboard/:path*",
    "/projects",
    "/projects/:path*",
    "/new-project",
    "/new-project/:path*",
    "/settings",
    "/settings/:path*",
    "/help",
    "/help/:path*",
    "/activities",
    "/activities/:path*",
    "/schedule",
    "/schedule/:path*",
  ],
};
