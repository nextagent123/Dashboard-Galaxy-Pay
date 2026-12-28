import { sessionHeaders } from "@/lib/session";

export async function POST(request) {
  return Response.json({ ok: true }, { headers: sessionHeaders(request, null) });
}
