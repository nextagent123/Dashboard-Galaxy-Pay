import { supabase } from "@/lib/supabase";
import { friendlyDbError, supabaseWriter } from "@/lib/supabaseAdmin";
import { verifyUser } from "@/lib/userStore";

// Login logs are stored per-month in dashboard_data: key = "login_logs_YYYY_MM"
// Each entry: { user, name, role, ts, ua }

function monthKey(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `login_logs_${y}_${m}`;
}

async function getLogs(key) {
  if (!supabase) return [];
  try {
    const { data } = await supabaseWriter()
      .from("dashboard_data")
      .select("data")
      .eq("key", key)
      .single();
    return Array.isArray(data?.data) ? data.data : [];
  } catch {
    return [];
  }
}

async function appendLog(key, entry) {
  if (!supabase) throw new Error("Supabase chưa cấu hình");
  const logs = await getLogs(key);
  logs.push(entry);
  const { error } = await supabaseWriter()
    .from("dashboard_data")
    .upsert({ key, data: logs });
  if (error) throw new Error(friendlyDbError(error.message));
}

// POST — record a login event (người đăng nhập lấy từ phiên, không tin dữ liệu gửi lên)
export async function POST(request) {
  try {
    const { type } = await request.json();
    const me = await verifyUser(request);
    if (!me) return Response.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

    const now = new Date().toISOString();
    const ua = request.headers.get("user-agent") || "";
    const entry = { user: me.u, name: me.name || "", role: me.role || "", ts: now, ua, type: type === "session" ? "session" : "login" };
    const key = monthKey(now);

    await appendLog(key, entry);
    return Response.json({ ok: true });
  } catch (e) {
    // Fire-and-forget — don't block login if logging fails
    return Response.json({ ok: false, error: e.message }, { status: 500 });
  }
}

// GET — retrieve login logs for given months
// ?months=2026-07,2026-08  or  ?from=2026-07&to=2026-08
export async function GET(request) {
  try {
    const me = await verifyUser(request);
    if (!me?.isAdmin) return Response.json({ error: "Chỉ admin được xem báo cáo đăng nhập." }, { status: me ? 403 : 401 });
    const { searchParams } = new URL(request.url);

    let keys = [];
    const monthsParam = searchParams.get("months");
    if (monthsParam) {
      keys = monthsParam.split(",").map((m) => `login_logs_${m.replace("-", "_")}`);
    } else {
      const from = searchParams.get("from");
      const to = searchParams.get("to") || from;
      if (!from) return Response.json({ error: "Cần tham số ?months= hoặc ?from=&to=" }, { status: 400 });

      const [fy, fm] = from.split("-").map(Number);
      const [ty, tm] = to.split("-").map(Number);
      let y = fy, m = fm;
      while (y < ty || (y === ty && m <= tm)) {
        keys.push(`login_logs_${y}_${String(m).padStart(2, "0")}`);
        m++;
        if (m > 12) { m = 1; y++; }
      }
    }

    const allLogs = [];
    for (const key of keys) {
      const logs = await getLogs(key);
      allLogs.push(...logs);
    }

    // Sort by timestamp
    allLogs.sort((a, b) => new Date(a.ts) - new Date(b.ts));

    return Response.json({ logs: allLogs, total: allLogs.length });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
