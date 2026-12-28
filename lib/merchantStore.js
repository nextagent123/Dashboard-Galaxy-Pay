// Đọc ghi hồ sơ merchant, chỉ chạy ở máy chủ.
import "server-only";
import { supabase } from "@/lib/supabase";
import { supabaseWriter } from "@/lib/supabaseAdmin";

const TABLE = "merchant_onboarding";
const HISTORY_TABLE = "merchant_status_history";

export async function getMerchants(filters = {}) {
  if (!supabase) return [];
  let q = supabaseWriter().from(TABLE).select("*").order("created_at", { ascending: false });
  if (filters.status) q = q.eq("status", filters.status);
  if (filters.sales_owner) q = q.eq("sales_owner", filters.sales_owner);
  if (filters.search) q = q.or(`company_name.ilike.%${filters.search}%,tax_id.ilike.%${filters.search}%,contact_name.ilike.%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getMerchantById(id) {
  if (!supabase) return null;
  const { data, error } = await supabaseWriter().from(TABLE).select("*").eq("id", id).single();
  if (error) return null;
  return data;
}

export async function getMerchantByToken(token) {
  if (!supabase) return null;
  const { data, error } = await supabaseWriter().from(TABLE).select("*").eq("form_token", token).single();
  if (error) return null;
  return data;
}

export async function createMerchant(merchant) {
  if (!supabase) throw new Error("Supabase chưa được cấu hình");
  const token = crypto.randomUUID();
  const record = {
    ...merchant,
    status: "moi_tao",
    form_token: token,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabaseWriter().from(TABLE).insert(record).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateMerchant(id, updates) {
  if (!supabase) throw new Error("Supabase chưa được cấu hình");
  const { data, error } = await supabaseWriter()
    .from(TABLE)
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateMerchantStatus(id, newStatus, changedBy, note) {
  if (!supabase) throw new Error("Supabase chưa được cấu hình");
  const merchant = await getMerchantById(id);
  if (!merchant) throw new Error("Không tìm thấy merchant");

  const { error: histError } = await supabaseWriter().from(HISTORY_TABLE).insert({
    merchant_id: id,
    from_status: merchant.status,
    to_status: newStatus,
    changed_by: changedBy,
    note: note || "",
    changed_at: new Date().toISOString(),
  });
  if (histError) throw new Error(histError.message);

  return updateMerchant(id, { status: newStatus });
}

export async function getStatusHistory(merchantId) {
  if (!supabase) return [];
  const { data, error } = await supabaseWriter()
    .from(HISTORY_TABLE)
    .select("*")
    .eq("merchant_id", merchantId)
    .order("changed_at", { ascending: true });
  if (error) return [];
  return data || [];
}
