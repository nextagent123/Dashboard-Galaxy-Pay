// Đọc danh sách tài khoản phía server (mặc định + đổi mật khẩu + tài khoản
// Supabase) để API route xác thực người gửi yêu cầu.
import { supabase } from "@/lib/supabase";
import { USERS, ADMIN_USERS, RESTRICTED_USERS } from "@/lib/auth";

async function readKey(key, fallback) {
  if (!supabase) return fallback;
  try {
    const { data } = await supabase.from("dashboard_data").select("data").eq("key", key).single();
    return data?.data ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loadAllUsers() {
  const [dynamic, overrides] = await Promise.all([readKey("users_dynamic", []), readKey("user_overrides", {})]);
  const defaults = USERS.map((u) => ({
    ...u,
    h: overrides?.[u.u] || u.h,
    isDefault: true,
    isAdmin: ADMIN_USERS.includes(u.u),
    allowedRoutes: RESTRICTED_USERS[u.u] || null,
  }));
  const dyn = (Array.isArray(dynamic) ? dynamic : []).map((u) => ({ ...u, isDefault: false }));
  return [...defaults, ...dyn];
}

// auth = { u, h } lấy từ phiên đăng nhập của trình duyệt.
export async function verifyUser(auth) {
  if (!auth?.u || !auth?.h) return null;
  const list = await loadAllUsers();
  const found = list.find((x) => x.u === auth.u && x.h === auth.h);
  return found ? { u: found.u, name: found.name, isAdmin: !!found.isAdmin } : null;
}
