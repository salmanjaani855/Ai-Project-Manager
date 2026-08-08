import { getSession } from "@/lib/auth";
import { jsonResponse, unauthorized } from "@/lib/api";

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();
  return jsonResponse({ user: session.user });
}
