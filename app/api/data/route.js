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
    const me = await verifyUser(request);
    if (!me) return Response.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    // Tài khoản chỉ xem Kế hoạch 2027 thì không nhận số liệu các báo cáo khác.
    if (me.allowedRoutes?.every((r) => r === "/kh2027" || r.startsWith("/kh2027/"))) return Response.json({ rows: [] });
    const db = supabaseWriter();
    if (!db) return Response.json({ rows: [] });
    const { data, error } = await db.from("dashboard_data").select("key, data").in("key", KEYS);
    if (error) throw new Error("Chưa đọc được số liệu.");
    return Response.json({ rows: data });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 503 });
  }
}
