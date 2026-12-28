// Client Supabase có quyền ghi, CHỈ dùng ở máy chủ (API route).
// Khóa anon (NEXT_PUBLIC_…) chỉ được đọc vì bảng dashboard_data bật RLS.
// Để ghi được, đặt secret SUPABASE_SERVICE_ROLE_KEY trong Cloudflare
// (Workers → dashboardkinhdoanh → Settings → Variables and Secrets, loại Secret).
import { createClient } from "@supabase/supabase-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { supabase } from "@/lib/supabase";

export function env(key) {
  try {
    const v = getCloudflareContext().env?.[key];
    if (v) return v;
  } catch {}
  return process.env[key];
}

let cached = null;
let cachedKey = null;

export function supabaseWriter() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || env("NEXT_PUBLIC_SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return supabase;
  if (cached && cachedKey === key) return cached;
  cached = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  cachedKey = key;
  return cached;
}

export const hasWriteKey = () => !!env("SUPABASE_SERVICE_ROLE_KEY");

// Đổi lỗi RLS khó hiểu thành hướng dẫn tiếng Việt.
export function friendlyDbError(message) {
  if (/row-level security/i.test(message || ""))
    return "Chưa lưu được: máy chủ chưa có khóa ghi Supabase (SUPABASE_SERVICE_ROLE_KEY). Admin cần thêm khóa này trong Cloudflare.";
  return message;
}
