import { checkPassword, makeToken, sessionCookie } from "@/lib/session";
import { loadAllUsers, publicUser } from "@/lib/userStore";

export async function POST(request) {
  try {
    const { username, password } = await request.json();
    const u = String(username || "").trim().toLowerCase();
    if (!u || !password) return Response.json({ error: "Vui lòng nhập tài khoản và mật khẩu." }, { status: 400 });
    const found = (await loadAllUsers()).find((x) => x.u === u);
    if (!found || !checkPassword(String(password), found.h))
      return Response.json({ error: "Tài khoản hoặc mật khẩu không đúng." }, { status: 401 });
    return Response.json({ user: publicUser(found) }, { headers: { "Set-Cookie": sessionCookie(request, makeToken(found)) } });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 503 });
  }
}
