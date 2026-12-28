import { sessionCookie } from "@/lib/session";

export async function POST(request) {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(request, "") } });
}
