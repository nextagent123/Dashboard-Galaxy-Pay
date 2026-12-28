import { supabaseWriter } from "@/lib/supabaseAdmin";
import { verifyUser } from "@/lib/userStore";

export const dynamic = "force-dynamic";

// Số liệu báo cáo trong Supabase, chỉ trả cho người đã đăng nhập.
const KEYS = [
  "kpi_target", "kpi_actual", "company", "khoi", "khoi_ytd", "pipeline", "products", "bdm",
  "ota_reports", "ota_monthly", "loa_sources", "channel_sales", "nvkd_sales",
];

export async function GET(request) {
  try {
    if (!(await verifyUser(request))) return Response.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    const db = supabaseWriter();
    if (!db) return Response.json({ rows: [] });
    const { data, error } = await db.from("dashboard_data").select("key, data").in("key", KEYS);
    if (error) throw new Error("Chưa đọc được số liệu.");
    return Response.json({ rows: data });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 503 });
  }
}
