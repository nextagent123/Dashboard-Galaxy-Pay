import { verifyUser } from "@/lib/userStore";
import { loadAll, saveMeta, saveProject } from "@/lib/kh2027/store";
import { can } from "@/lib/kh2027/perm";
import { getProjects, isLocked, metricDefs, todayISO } from "@/lib/kh2027/calc";
import { BASE_PROJECTS } from "@/lib/kh2027/baseData";
import { ROLES, STAGE_BY_KEY } from "@/lib/kh2027/model";

export const dynamic = "force-dynamic";

const AUDIT_MAX = 400;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ROLE_KEYS = ROLES.map((r) => r.key);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const deny = (msg = "Anh/chị không có quyền thực hiện thao tác này.") => {
  throw new HttpError(403, msg);
};
const bad = (msg) => {
  throw new HttpError(400, msg);
};

function num(v) {
  if (v === "" || v == null) return null;
  const n = Number(String(v).replace(",", "."));
  if (!Number.isFinite(n)) bad(`Giá trị không hợp lệ: ${v}`);
  return n;
}
function dateOrNull(v) {
  if (v === "" || v == null) return null;
  if (!DATE_RE.test(v)) bad(`Ngày không hợp lệ: ${v}`);
  return v;
}
function pushAudit(ps, entry) {
  ps.audit = [entry, ...(ps.audit || [])].slice(0, AUDIT_MAX);
}
function projectExists(state, ma) {
  return getProjects(state).some((p) => p.ma === ma);
}

export async function GET(request) {
  try {
    if (!(await verifyUser(request))) throw new HttpError(401, "Vui lòng đăng nhập.");
    const state = await loadAll();
    return Response.json({ state, today: todayISO() });
  } catch (e) {
    return Response.json({ error: e.message }, { status: e.status || 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const user = await verifyUser(request);
    if (!user) throw new HttpError(401, "Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại.");
    const state = await loadAll();
    const now = new Date().toISOString();
    const by = user.u;
    const today = todayISO();

    const proj = (ma) => {
      if (!projectExists(state, ma)) bad(`Không có dự án ${ma}`);
      return state.projects[ma] || (state.projects[ma] = {});
    };

    switch (body.action) {
      case "golive.update": {
        const { ma, fields = {}, reason = "" } = body;
        const ps = proj(ma);
        const g = (ps.golive = ps.golive || {});
        g.hist = g.hist || [];
        const changes = [];
        const set = (field, value, perm) => {
          if (!(field in fields)) return;
          if (!can(state, user, perm, ma)) deny();
          const old = g[field] ?? null;
          if ((old ?? null) === (value ?? null)) return;
          g[field] = value;
          changes.push({ field, old, new: value });
        };
        set("target", dateOrNull(fields.target), "golive.target");
        set("agreed", "agreed" in fields ? !!fields.agreed : undefined, "golive.agree");
        set("commit", dateOrNull(fields.commit), "golive.tech");
        if ("stage" in fields && fields.stage && !STAGE_BY_KEY[fields.stage]) bad("Giai đoạn không hợp lệ");
        set("stage", fields.stage || null, "golive.tech");
        set("actual", dateOrNull(fields.actual), "golive.tech");
        set("blocker", "blocker" in fields ? String(fields.blocker || "").slice(0, 1000) : undefined, "golive.tech");
        const commitChange = changes.find((c) => c.field === "commit");
        if (commitChange && commitChange.old && !String(reason).trim()) bad("Đổi ngày cam kết cần ghi lý do.");
        if (!changes.length) break;
        for (const c of changes) {
          const entry = { at: now, by, ...c, reason: String(reason || "").slice(0, 500) };
          g.hist.unshift(entry);
          pushAudit(ps, { ...entry, field: `golive.${c.field}` });
        }
        g.hist = g.hist.slice(0, 200);
        await saveProject(ma, ps);
        break;
      }

      case "actual.save": {
        const m = Number(body.m);
        if (!(m >= 1 && m <= 12)) bad("Tháng không hợp lệ");
        if (isLocked(state, m, today)) deny(`Số tháng ${m} đã khóa. Nhờ Kế toán hoặc Admin mở khóa trước khi sửa.`);
        const touched = new Set();
        for (const row of body.rows || []) {
          const ps = proj(row.ma);
          const e = ((ps.actuals = ps.actuals || {})[m] = ps.actuals[m] || {});
          for (const [part, perm, keys] of [["pic", "actual.pic", ["GMV", "DT", "LN"]], ["kt", "actual.kt", ["DT", "LN"]]]) {
            if (!row[part]) continue;
            const vals = {};
            let changed = false;
            for (const k of keys) {
              if (!(k in row[part])) continue;
              const v = num(row[part][k]);
              const old = e[part]?.[k] ?? null;
              if (old !== v) {
                changed = true;
                pushAudit(ps, { at: now, by, m, field: `${part}.${k}`, old, new: v });
              }
              vals[k] = v;
            }
            if (!changed) continue;
            if (!can(state, user, perm, row.ma)) deny(`Anh/chị không có quyền ${part === "kt" ? "xác nhận" : "nhập"} số cho dự án ${row.ma}.`);
            e[part] = { ...(e[part] || {}), ...vals, by, at: now };
            touched.add(row.ma);
          }
        }
        for (const ma of touched) await saveProject(ma, state.projects[ma]);
        break;
      }

      case "metric.save": {
        const { ma } = body;
        const m = Number(body.m);
        if (!(m >= 1 && m <= 12)) bad("Tháng không hợp lệ");
        if (!can(state, user, "actual.pic", ma)) deny();
        if (isLocked(state, m, today)) deny(`Số tháng ${m} đã khóa.`);
        const ps = proj(ma);
        const met = (ps.metrics = ps.metrics || {});
        met.values = met.values || {};
        for (const [id, raw] of Object.entries(body.values || {})) {
          const v = num(raw);
          const old = met.values[id]?.[m] ?? null;
          if (old === v) continue;
          (met.values[id] = met.values[id] || {})[m] = v;
          pushAudit(ps, { at: now, by, m, field: `metric.${id}`, old, new: v });
        }
        await saveProject(ma, ps);
        break;
      }

      case "metric.defs": {
        const { ma } = body;
        const ps = proj(ma);
        const oldDefs = metricDefs(state, ma);
        const defs = (body.defs || []).slice(0, 30).map((d, i) => ({
          id: String(d.id || `c${Date.now()}${i}`).slice(0, 24),
          name: String(d.name || "").trim().slice(0, 120),
          unit: String(d.unit || "").trim().slice(0, 30),
          tier: d.tier === "bao_truoc" ? "bao_truoc" : "van_hanh",
          target: num(d.target),
        })).filter((d) => d.name);
        const structural = JSON.stringify(defs.map(({ target, ...d }) => d)) !== JSON.stringify(oldDefs.map(({ target, ...d }) => d));
        const targetsChanged = defs.some((d) => (oldDefs.find((o) => o.id === d.id)?.target ?? null) !== d.target);
        if (structural && !can(state, user, "actual.pic", ma) && !can(state, user, "metric.target", ma)) deny();
        if (targetsChanged && !can(state, user, "metric.target", ma)) deny("Chỉ Trưởng phòng / Khối Kinh doanh được duyệt mục tiêu chỉ số.");
        ps.metrics = { ...(ps.metrics || {}), defs };
        pushAudit(ps, { at: now, by, field: "metric.defs", old: null, new: `${defs.length} chỉ số` });
        await saveProject(ma, ps);
        break;
      }

      case "issue.add": {
        const { ma, issue = {} } = body;
        if (!can(state, user, "actual.pic", ma) && !can(state, user, "golive.tech", ma)) deny();
        const ps = proj(ma);
        const cause = String(issue.cause || "").trim();
        const action = String(issue.action || "").trim();
        if (!cause || !action || !issue.owner || !issue.due) bad("Cần đủ nguyên nhân, hành động, người xử lý và hạn xử lý.");
        const it = {
          id: `i${Date.now().toString(36)}`,
          tier: String(issue.tier || "ket_qua"),
          cause: cause.slice(0, 1000),
          action: action.slice(0, 1000),
          owner: String(issue.owner).slice(0, 80),
          due: dateOrNull(issue.due),
          state: "mo",
          by,
          at: now,
        };
        ps.issues = [it, ...(ps.issues || [])].slice(0, 200);
        pushAudit(ps, { at: now, by, field: "issue.add", old: null, new: it.cause.slice(0, 80) });
        await saveProject(ma, ps);
        break;
      }

      case "issue.update": {
        const { ma, id } = body;
        if (!can(state, user, "actual.pic", ma) && !can(state, user, "golive.tech", ma)) deny();
        const ps = proj(ma);
        const it = (ps.issues || []).find((x) => x.id === id);
        if (!it) bad("Không tìm thấy mục cần cập nhật");
        const st = body.state === "xong" ? "xong" : "mo";
        if (it.state !== st) {
          pushAudit(ps, { at: now, by, field: "issue.state", old: it.state, new: st });
          it.state = st;
          it.closedAt = st === "xong" ? now : null;
        }
        await saveProject(ma, ps);
        break;
      }

      case "lock.set": {
        if (!can(state, user, "lock")) deny("Chỉ Kế toán hoặc Admin được khóa / mở khóa số.");
        const m = Number(body.m);
        if (!(m >= 1 && m <= 12)) bad("Tháng không hợp lệ");
        const L = state.locks;
        L.manual = L.manual || {};
        L.unlocked = L.unlocked || {};
        if (body.locked) {
          L.manual[m] = { by, at: now };
          delete L.unlocked[m];
        } else {
          delete L.manual[m];
          L.unlocked[m] = { by, at: now };
        }
        await saveMeta("locks", L);
        break;
      }

      case "assign.set": {
        const { ma } = body;
        if (!can(state, user, "assign", ma)) deny("Chỉ Trưởng phòng / Khối Kinh doanh hoặc Admin được giao PIC.");
        if (!projectExists(state, ma)) bad(`Không có dự án ${ma}`);
        const R = state.roles;
        R.assign = R.assign || {};
        R.assign[ma] = { pic: body.pic || null, techhub: body.techhub || null };
        await saveMeta("roles", R);
        break;
      }

      case "roles.set": {
        if (!user.isAdmin) deny("Chỉ Admin được gán vai trò.");
        const R = state.roles;
        R.users = R.users || {};
        const roles = (body.roles || []).filter((r) => ROLE_KEYS.includes(r));
        if (roles.length) R.users[body.u] = roles;
        else delete R.users[body.u];
        await saveMeta("roles", R);
        break;
      }

      case "plan.import": {
        if (!user.isAdmin) deny("Chỉ Admin được nạp kế hoạch.");
        const rows = body.rows || [];
        if (!rows.length) bad("File kế hoạch trống");
        const base = new Map(getProjects(state).map((p) => [p.ma, structuredClone(p)]));
        const fresh = new Map();
        for (const r of rows) {
          const ma = String(r.ma_du_an || "").trim();
          const k = String(r.chi_tieu || "").trim().toUpperCase();
          const t = Number(r.thang);
          if (!ma || !["GMV", "DT", "LN"].includes(k) || !(t >= 1 && t <= 12)) bad(`Dòng không hợp lệ: ${JSON.stringify(r).slice(0, 120)}`);
          if (!fresh.has(ma)) {
            const old = base.get(ma) || BASE_PROJECTS.find((p) => p.ma === ma);
            const group = old?.group || ma.split(".")[0];
            fresh.set(ma, {
              ...(old || { ma, short: r.ten_du_an || ma, pipeline: true }),
              name: String(r.ten_du_an || old?.name || ma).trim(),
              level: String(r.muc_do || old?.level || "TN").trim().toUpperCase() === "DTK" ? "DTK" : "TN",
              group: ["1", "2", "3", "4", "5", "6"].includes(group) ? group : "6",
              plan: { GMV: Array(12).fill(0), DT: Array(12).fill(0), LN: Array(12).fill(0) },
            });
          }
          fresh.get(ma).plan[k][t - 1] += num(r.gia_tri_ty_dong) || 0;
        }
        // Dự án có trong kế hoạch cũ nhưng không có trong file mới: giữ lại với KH = 0 để không mất lịch sử.
        for (const [ma, p] of base) {
          if (!fresh.has(ma)) fresh.set(ma, { ...p, plan: { GMV: Array(12).fill(0), DT: Array(12).fill(0), LN: Array(12).fill(0) } });
        }
        const projects = [...fresh.values()].map((p) => {
          const first = p.plan.DT.findIndex((v) => v > 0);
          const firstG = p.plan.GMV.findIndex((v) => v > 0);
          const s = first >= 0 ? first + 1 : firstG >= 0 ? firstG + 1 : p.start;
          return { ...p, start: s || null };
        });
        const order = (ma) => ma.split(".").map((x) => x.padStart(3, "0")).join(".");
        projects.sort((a, b) => order(a.ma).localeCompare(order(b.ma)));
        const id = `kh-${now.slice(0, 19).replace(/[-:T]/g, "")}`;
        const label = String(body.label || "").trim().slice(0, 80) || `Kế hoạch nạp ${now.slice(0, 10)}`;
        state.plans.versions = [...(state.plans.versions || []), { id, label, at: now, by, projects }].slice(-12);
        state.plans.active = id;
        await saveMeta("plans", state.plans);
        break;
      }

      case "plan.activate": {
        if (!user.isAdmin) deny("Chỉ Admin được đổi phiên bản kế hoạch.");
        const id = body.id || null;
        if (id && !(state.plans.versions || []).some((v) => v.id === id)) bad("Không tìm thấy phiên bản");
        state.plans.active = id;
        await saveMeta("plans", state.plans);
        break;
      }

      default:
        bad("Thao tác không hợp lệ");
    }

    const fresh = await loadAll();
    return Response.json({ ok: true, state: fresh, today });
  } catch (e) {
    return Response.json({ error: e.message }, { status: e.status || 500 });
  }
}
