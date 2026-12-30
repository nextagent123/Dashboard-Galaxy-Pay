// Danh sách tài khoản phía máy chủ (mặc định + mật khẩu đã đổi + tài khoản thêm
// mới trong Supabase) và việc xác thực người gửi yêu cầu.
import "server-only";
import { supabase } from "@/lib/supabase";
import { friendlyDbError, supabaseWriter } from "@/lib/supabaseAdmin";
import { readToken, tokenValid } from "@/lib/session";
import { USERS, ADMIN_USERS, RESTRICTED_USERS } from "@/lib/users";

const DYNAMIC = "users_dynamic";
const OVERRIDES = "user_overrides";
const mem = globalThis.__usersMem || (globalThis.__usersMem = {}); // chạy thử không có Supabase

// Lỗi đọc thì báo lỗi, không coi như chưa có gì: nếu không, mật khẩu cũ lại dùng được.
export async function readKey(key, fallback) {
  if (!supabase) return structuredClone(mem[key] ?? fallback);
  const { data, error } = await supabaseWriter().from("dashboard_data").select("data").eq("key", key).maybeSingle();
  if (error) throw new Error("Chưa đọc được dữ liệu, vui lòng thử lại.");
  return data?.data ?? fallback;
}

export async function writeKey(key, value) {
  if (!supabase) {
    mem[key] = structuredClone(value);
    return;
  }
  const { error } = await supabaseWriter().from("dashboard_data").upsert({ key, data: value });
  if (error) throw new Error(friendlyDbError(error.message));
}

export async function removeKeys(keys) {
  if (!supabase) return keys.forEach((k) => delete mem[k]);
  const { error } = await supabaseWriter().from("dashboard_data").delete().in("key", keys);
  if (error) throw new Error(friendlyDbError(error.message));
}

export const isDefaultUser = (u) => USERS.some((x) => x.u === u);
export const loadDynamic = () => readKey(DYNAMIC, []);
export const saveDynamic = (list) => writeKey(DYNAMIC, list);
export const loadOverrides = () => readKey(OVERRIDES, {});
export const saveOverrides = (map) => writeKey(OVERRIDES, map);

export async function loadAllUsers() {
  const [dynamic, overrides] = await Promise.all([loadDynamic(), loadOverrides()]);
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

// Bản gửi về trình duyệt: không bao giờ kèm mã mật khẩu.
export const publicUser = ({ u, name, role, ini, isDefault, isAdmin, allowedRoutes }) => ({
  u, name, role, ini, isDefault: !!isDefault, isAdmin: !!isAdmin, allowedRoutes: allowedRoutes || null,
});

// Người đang đăng nhập theo cookie của yêu cầu (kèm h, chỉ dùng ở máy chủ).
export async function verifyUser(request) {
  const token = readToken(request);
  if (!token) return null;
  const found = (await loadAllUsers()).find((x) => x.u === token.u);
  return found && tokenValid(token, found) ? found : null;
}
