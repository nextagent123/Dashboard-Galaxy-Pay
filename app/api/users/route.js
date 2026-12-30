import { hashPassword, sessionHeaders } from "@/lib/session";
import { forgetUser } from "@/lib/emmaStore";
import {
  isDefaultUser, loadAllUsers, loadDynamic, loadOverrides, publicUser, saveDynamic, saveOverrides, verifyUser,
} from "@/lib/userStore";

export const dynamic = "force-dynamic";

const fail = (error, status = 400) => Response.json({ error }, { status });
const MIN_PASSWORD = 6;

// Chỉ admin đang đăng nhập được thêm, sửa, xóa tài khoản.
const adminOnly = (handler) => async (request) => {
  try {
    const me = await verifyUser(request);
    if (!me) return fail("Phiên đăng nhập đã hết, vui lòng đăng nhập lại.", 401);
    if (!me.isAdmin) return fail("Chỉ admin được quản lý tài khoản.", 403);
    return await handler(request, await request.json(), me);
  } catch (e) {
    return fail(e.message, 500);
  }
};

export async function GET(request) {
  try {
    if (!(await verifyUser(request))) return fail("Vui lòng đăng nhập.", 401);
    return Response.json({ users: (await loadAllUsers()).map(publicUser) });
  } catch (e) {
    return fail(e.message, 503);
  }
}

export const POST = adminOnly(async (request, body) => {
  const { username, password, name, role, initials, isAdmin, allowedRoutes } = body;
  if (!username || !password || !name) return fail("Thiếu thông tin bắt buộc");
  if (!/^[a-z0-9_.-]{3,}$/.test(username)) return fail("Tên đăng nhập tối thiểu 3 ký tự, chỉ chữ thường/số/._-");
  if (String(password).length < MIN_PASSWORD) return fail("Mật khẩu tối thiểu 6 ký tự.");
  if (isDefaultUser(username)) return fail("Username đã tồn tại trong hệ thống mặc định");

  const list = await loadDynamic();
  if (list.find((u) => u.u === username)) return fail("Username đã tồn tại");
  const ini = initials || name.split(/\s+/).map((w) => w[0]).join("").toUpperCase().slice(0, 2) || "U";
  const user = {
    u: username,
    h: hashPassword(String(password)),
    name,
    role: role || "",
    ini,
    isAdmin: !!isAdmin,
    allowedRoutes: allowedRoutes || null,
  };
  await saveDynamic([...list, user]);
  return Response.json({ ok: true, user: publicUser(user) });
});

export const DELETE = adminOnly(async (request, { username }) => {
  if (isDefaultUser(username)) return fail("Không thể xóa tài khoản mặc định");
  const list = await loadDynamic();
  const rest = list.filter((u) => u.u !== username);
  if (rest.length === list.length) return fail("Không tìm thấy tài khoản", 404);
  await saveDynamic(rest);
  await forgetUser(username); // người dùng lại tên này sau đó không thấy trí nhớ cũ
  return Response.json({ ok: true });
});

export const PATCH = adminOnly(async (request, body, me) => {
  const { username, password, name, role, isAdmin, allowedRoutes } = body;
  if (!username) return fail("Thiếu username");
  if (password !== undefined && String(password).length < MIN_PASSWORD) return fail("Mật khẩu tối thiểu 6 ký tự.");
  const h = password !== undefined ? hashPassword(String(password)) : null;

  if (isDefaultUser(username)) {
    if (h) await saveOverrides({ ...(await loadOverrides()), [username]: h });
  } else {
    const list = await loadDynamic();
    const user = list.find((u) => u.u === username);
    if (!user) return fail("Không tìm thấy tài khoản", 404);
    if (h) user.h = h;
    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (isAdmin !== undefined) user.isAdmin = !!isAdmin;
    if (allowedRoutes !== undefined) user.allowedRoutes = allowedRoutes;
    await saveDynamic(list);
  }
  // Admin đổi mật khẩu của chính mình: cấp phiên mới để không bị đẩy ra ngoài.
  const headers = h && me.u === username ? sessionHeaders(request, { u: me.u, h }) : {};
  return Response.json({ ok: true }, { headers });
});
