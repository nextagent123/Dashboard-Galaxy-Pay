// API mục Quản lý đầu vào 2027: đọc phần admin đã sửa và lưu thay đổi (chỉ admin).
import { supabase } from "@/lib/supabase";
import { friendlyDbError, supabaseWriter } from "@/lib/supabaseAdmin";
import { verifyUser } from "@/lib/userStore";
import { BASE_ITEMS, GOLIVE_OPTIONS, STATUS_BY_KEY } from "@/lib/dauvao2027/data";

export const dynamic = "force-dynamic";

const KEY = "dauvao2027";
const HIST_MAX = 300;
const mem = globalThis.__dauvaoMem || (globalThis.__dauvaoMem = { value: null });
const GOLIVE_OK = new Set(GOLIVE_OPTIONS.map(([v]) => v));

async function load() {
  if (!supabase) return mem.value || { items: {}, hist: [] };
  const { data, error } = await supabaseWriter().from("dashboard_data").select("data").eq("key", KEY).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.data || { items: {}, hist: [] };
}

async function save(value) {
  if (!supabase) {
    mem.value = structuredClone(value);
    return;
  }
  const { error } = await supabaseWriter().from("dashboard_data").upsert({ key: KEY, data: value });
  if (error) throw new Error(friendlyDbError(error.message));
}

const text = (v) => String(v ?? "").trim().slice(0, 200);

export async function GET(request) {
  try {
    if (!(await verifyUser(request))) return Response.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    return Response.json({ store: await load() });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const user = await verifyUser(request);
    if (!user) return Response.json({ error: "Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại." }, { status: 401 });
    if (!user.isAdmin) return Response.json({ error: "Chỉ admin được cập nhật mục Quản lý đầu vào." }, { status: 403 });
    const base = BASE_ITEMS.find((x) => x.id === body.id);
    if (!base) return Response.json({ error: "Không tìm thấy dự án." }, { status: 400 });

    const f = body.fields || {};
    const next = {};
    if ("status" in f) {
      if (!STATUS_BY_KEY[f.status]) return Response.json({ error: "Tiến độ không hợp lệ." }, { status: 400 });
      next.status = f.status;
    }
    if ("golive" in f) {
      const g = f.golive || "";
      if (!GOLIVE_OK.has(g)) return Response.json({ error: "Mốc go-live không hợp lệ." }, { status: 400 });
      next.golive = g || null;
    }
    if ("kb" in f) {
      if (![null, "", "KB1", "KB2"].includes(f.kb)) return Response.json({ error: "Kịch bản không hợp lệ." }, { status: 400 });
      next.kb = f.kb || null;
    }
    if ("target" in f) next.target = text(f.target);
    if ("note" in f) next.note = text(f.note);

    const store = await load();
    const prev = { ...base, ...(store.items?.[base.id] || {}) };
    const changes = Object.entries(next).filter(([k, v]) => (prev[k] ?? null) !== (v ?? null));
    if (!changes.length) return Response.json({ store });

    store.items = { ...(store.items || {}), [base.id]: { ...(store.items?.[base.id] || {}), ...next } };
    store.hist = [
      { at: new Date().toISOString(), by: user.u, name: user.name, id: base.id, project: base.project, changes: changes.map(([k, v]) => ({ k, from: prev[k] ?? null, to: v ?? null })) },
      ...(store.hist || []),
    ].slice(0, HIST_MAX);
    await save(store);
    return Response.json({ store });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
