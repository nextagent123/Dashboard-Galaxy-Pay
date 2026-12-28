// Lưu trữ module Kế hoạch 2027 trong bảng Supabase `dashboard_data`
// (key → JSON). Mỗi dự án một dòng để hạn chế ghi đè khi nhiều người cùng sửa.
//   kh2027_plans   – phiên bản kế hoạch đã nạp + phiên bản đang dùng
//   kh2027_roles   – vai trò người dùng + giao PIC / đầu mối Tech Hub
//   kh2027_locks   – khóa / mở khóa tháng
//   kh2027_p_<mã>  – go-live, số thực hiện, chỉ số, nguyên nhân/hành động, lịch sử
// Khi chạy local không có Supabase thì dùng bộ nhớ tạm (mất khi khởi động lại).

import { supabase } from "@/lib/supabase";
import { friendlyDbError, supabaseWriter } from "@/lib/supabaseAdmin";

const PREFIX = "kh2027_";
const mem = globalThis.__kh2027Mem || (globalThis.__kh2027Mem = new Map());

export const projectKey = (ma) => `${PREFIX}p_${ma}`;

export async function loadAll() {
  const rows = {};
  if (supabase) {
    const { data, error } = await supabaseWriter().from("dashboard_data").select("key,data").like("key", `${PREFIX}%`);
    if (error) throw new Error(error.message);
    for (const r of data || []) rows[r.key] = r.data;
  } else {
    for (const [k, v] of mem) rows[k] = structuredClone(v);
  }
  const state = {
    plans: rows[`${PREFIX}plans`] || { active: null, versions: [] },
    roles: rows[`${PREFIX}roles`] || { users: {}, assign: {} },
    locks: rows[`${PREFIX}locks`] || { manual: {}, unlocked: {} },
    projects: {},
    storage: supabase ? "supabase" : "memory",
  };
  for (const [k, v] of Object.entries(rows)) {
    if (k.startsWith(`${PREFIX}p_`)) state.projects[k.slice(`${PREFIX}p_`.length)] = v;
  }
  return state;
}

export async function saveKey(key, data) {
  if (supabase) {
    const { error } = await supabaseWriter().from("dashboard_data").upsert({ key, data });
    if (error) throw new Error(friendlyDbError(error.message));
  } else {
    mem.set(key, structuredClone(data));
  }
}

export const saveMeta = (name, data) => saveKey(`${PREFIX}${name}`, data);
export const saveProject = (ma, data) => saveKey(projectKey(ma), data);
