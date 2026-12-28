import { makeToken, sessionCookie } from "@/lib/session";
import { publicUser, verifyUser } from "@/lib/userStore";

export const dynamic = "force-dynamic";

// Khôi phục phiên khi mở trang, đồng thời gia hạn thêm 30 ngày.
export async function GET(request) {
  try {
    const user = await verifyUser(request);
    if (!user) return Response.json({ user: null });
    return Response.json({ user: publicUser(user) }, { headers: { "Set-Cookie": sessionCookie(request, makeToken(user)) } });
  } catch (e) {
    return Response.json({ user: null, error: e.message }, { status: 503 });
  }
}
