"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { NAV_SECTIONS } from "@/lib/nav";

const INPUT = {
  background: "var(--surface-soft)",
  border: "1px solid var(--border)",
  borderRadius: 9,
  padding: "10px 12px",
  fontSize: 13.5,
  color: "var(--text-strong)",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

const ALL_ROUTES = NAV_SECTIONS.flatMap((s) =>
  s.items.filter((i) => !i.adminOnly).map((i) => ({ href: i.href, label: i.label, section: s.header }))
);

const SECTIONS_FOR_PICKER = NAV_SECTIONS.map((s) => ({
  header: s.header,
  routes: s.items.filter((i) => !i.adminOnly).map((i) => ({ href: i.href, label: i.label })),
})).filter((s) => s.routes.length > 0);

function RoutesPicker({ value, onChange }) {
  const isFullAccess = !value;
  const selected = new Set(value || []);

  function toggleFullAccess() {
    onChange(isFullAccess ? ["/"] : null);
  }

  function toggleRoute(href) {
    const next = new Set(selected);
    if (next.has(href)) next.delete(href);
    else next.add(href);
    if (next.size === 0) next.add("/");
    onChange([...next]);
  }

  function toggleSection(routes) {
    const hrefs = routes.map((r) => r.href);
    const allSelected = hrefs.every((h) => selected.has(h));
    const next = new Set(selected);
    if (allSelected) hrefs.forEach((h) => next.delete(h));
    else hrefs.forEach((h) => next.add(h));
    if (next.size === 0) next.add("/");
    onChange([...next]);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={isFullAccess}
          onChange={toggleFullAccess}
          style={{ accentColor: "var(--accent)", width: 16, height: 16 }}
        />
        <span style={{ fontSize: 13, fontWeight: 600, color: isFullAccess ? "var(--green)" : "var(--text-dim)" }}>
          Toàn quyền truy cập
        </span>
      </label>
      {!isFullAccess && (
        <div style={{
          display: "flex", flexDirection: "column", gap: 6,
          padding: "12px 14px", borderRadius: 10,
          background: "var(--surface-hover)", border: "1px solid var(--border-soft)",
          maxHeight: 240, overflowY: "auto",
        }}>
          {SECTIONS_FOR_PICKER.map((s) => {
            const allChecked = s.routes.every((r) => selected.has(r.href));
            const someChecked = s.routes.some((r) => selected.has(r.href));
            return (
              <div key={s.header}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "4px 0" }}>
                  <input
                    type="checkbox"
                    checked={allChecked}
                    ref={(el) => { if (el) el.indeterminate = someChecked && !allChecked; }}
                    onChange={() => toggleSection(s.routes)}
                    style={{ accentColor: "var(--accent)", width: 14, height: 14 }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>
                    {s.header}
                  </span>
                </label>
                <div style={{ paddingLeft: 22, display: "flex", flexDirection: "column", gap: 2 }}>
                  {s.routes.map((r) => (
                    <label key={r.href} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "3px 0" }}>
                      <input
                        type="checkbox"
                        checked={selected.has(r.href)}
                        onChange={() => toggleRoute(r.href)}
                        style={{ accentColor: "var(--accent)", width: 13, height: 13 }}
                      />
                      <span style={{ fontSize: 12.5, color: selected.has(r.href) ? "var(--text-strong)" : "var(--text-faint)" }}>
                        {r.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function QuanTriPage() {
  const { allUsers, deleteUser, resetPassword, signup, updateUser } = useAuth();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [newRoutes, setNewRoutes] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const defaultCount = allUsers.filter((u) => u.isDefault).length;
  const dynamicCount = allUsers.length - defaultCount;

  const filtered = search
    ? allUsers.filter(
        (u) =>
          u.name.toLowerCase().includes(search.toLowerCase()) ||
          u.u.toLowerCase().includes(search.toLowerCase()) ||
          (u.role || "").toLowerCase().includes(search.toLowerCase())
      )
    : allUsers;

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const res = await signup({
      name, role, username, password, password2,
      isAdmin: newIsAdmin,
      allowedRoutes: newRoutes,
    });
    setLoading(false);
    if (!res.ok) { setError(res.error); setSuccess(""); return; }
    setName(""); setRole(""); setUsername(""); setPassword(""); setPassword2("");
    setNewIsAdmin(false); setNewRoutes(null);
    setError(""); setSuccess(res.message);
  }

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPw, setResetPw] = useState("");
  const [resetPw2, setResetPw2] = useState("");
  const [resetErr, setResetErr] = useState("");

  async function handleResetSubmit(e) {
    e.preventDefault();
    if (resetPw.length < 6) { setResetErr("Mật khẩu phải tối thiểu 6 ký tự."); return; }
    if (resetPw !== resetPw2) { setResetErr("Mật khẩu nhập lại không khớp."); return; }
    const err = await resetPassword(resetTarget, resetPw);
    if (err) { setResetErr(err); return; }
    setResetTarget(null); setResetPw(""); setResetPw2(""); setResetErr("");
    setSuccess("Đã đổi mật khẩu cho @" + resetTarget);
  }

  async function handleDelete(u) {
    if (!confirm("Xóa tài khoản @" + u + "?")) return;
    const err = await deleteUser(u);
    if (err) setError(err);
    else setSuccess("Đã xóa tài khoản @" + u);
  }

  const [editTarget, setEditTarget] = useState(null);
  const [editRoutes, setEditRoutes] = useState(null);
  const [editAdmin, setEditAdmin] = useState(false);

  function openEdit(u) {
    setEditTarget(u.u);
    setEditRoutes(u.allowedRoutes || null);
    setEditAdmin(!!u.isAdmin);
  }

  async function handleEditSave() {
    const err = await updateUser(editTarget, {
      isAdmin: editAdmin,
      allowedRoutes: editRoutes,
    });
    if (err) { setError(err); return; }
    setEditTarget(null);
    setSuccess("Đã cập nhật quyền cho @" + editTarget);
  }

  return (
    <>
      <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.4, marginBottom: -16 }}>
        Quản lý tài khoản
      </h1>
      <p style={{ fontSize: 14, color: "var(--text-dim)" }}>
        Tạo mới, phân quyền, đổi mật khẩu và quản lý người dùng hệ thống
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 14 }}>
        <div className="card" style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: "var(--accent-solid)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700, color: "#fff",
          }}>
            {allUsers.length}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Tổng tài khoản</div>
            <div style={{ fontSize: 12, color: "var(--text-dim)" }}>
              {defaultCount} mặc định · {dynamicCount} Supabase
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: "var(--green)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Lưu trữ</div>
            <div style={{ fontSize: 12, color: "var(--text-dim)" }}>Supabase · Đồng bộ mọi thiết bị</div>
          </div>
        </div>

        <div className="card" style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: "var(--amber)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Bảo mật</div>
            <div style={{ fontSize: 12, color: "var(--text-dim)" }}>Mật khẩu SHA-256</div>
          </div>
        </div>
      </div>

      {success && (
        <div style={{ fontSize: 12.5, color: "var(--green)", background: "color-mix(in srgb, var(--green) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--green) 22%, transparent)", borderRadius: 8, padding: "9px 12px", marginBottom: 16 }}>
          {success}
        </div>
      )}

      {/* User list */}
      <div className="card" style={{ padding: 0, marginBottom: 24, overflow: "hidden" }}>
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--border-soft)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, }}>
            Danh sách người dùng
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm..."
            style={{ ...INPUT, maxWidth: 220, padding: "7px 12px", fontSize: 12.5 }}
          />
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border-soft)" }}>
                <th style={TH}></th>
                <th style={TH}>Họ tên</th>
                <th style={TH}>Username</th>
                <th style={TH}>Chức vụ</th>
                <th style={TH}>Quyền</th>
                <th style={TH}>Truy cập</th>
                <th style={TH}>Loại</th>
                <th style={{ ...TH, textAlign: "right" }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const routeCount = u.allowedRoutes ? u.allowedRoutes.length : ALL_ROUTES.length;
                return (
                  <tr key={u.u} style={{ borderBottom: "1px solid var(--border-faint)" }}>
                    <td style={{ ...TD, width: 48 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 9,
                        background: u.isDefault
                          ? "var(--text-faint)"
                          : "#1a4a4a",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontWeight: 700, fontSize: 12, color: "#fff",
                      }}>
                        {u.ini}
                      </div>
                    </td>
                    <td style={{ ...TD, fontWeight: 600 }}>{u.name}</td>
                    <td style={TD}>
                      <span className="mono" style={{ color: "var(--accent-soft)", fontSize: 12 }}>@{u.u}</span>
                    </td>
                    <td style={{ ...TD, color: "var(--text-dim)" }}>{u.role}</td>
                    <td style={TD}>
                      {u.isAdmin ? (
                        <span style={{
                          display: "inline-block", padding: "3px 8px", borderRadius: 6,
                          fontSize: 12, fontWeight: 600,
                          background: "color-mix(in srgb, var(--amber) 12%, transparent)", color: "var(--amber)",
                          border: "1px solid color-mix(in srgb, var(--amber) 25%, transparent)",
                        }}>Admin</span>
                      ) : (
                        <span style={{
                          display: "inline-block", padding: "3px 8px", borderRadius: 6,
                          fontSize: 12, fontWeight: 600,
                          background: "rgba(107,114,128,0.12)", color: "var(--text-faint)",
                          border: "1px solid rgba(107,114,128,0.2)",
                        }}>User</span>
                      )}
                    </td>
                    <td style={TD}>
                      <span style={{ fontSize: 12, color: u.allowedRoutes ? "var(--amber)" : "var(--green)", fontWeight: 600 }}>
                        {u.allowedRoutes ? `${routeCount} trang` : "Toàn quyền"}
                      </span>
                    </td>
                    <td style={TD}>
                      <span style={{
                        display: "inline-block", padding: "3px 8px", borderRadius: 6,
                        fontSize: 12, fontWeight: 600,
                        background: u.isDefault ? "color-mix(in srgb, var(--accent) 12%, transparent)" : "color-mix(in srgb, var(--green) 12%, transparent)",
                        color: u.isDefault ? "var(--accent-light)" : "var(--green)",
                        border: `1px solid ${u.isDefault ? "color-mix(in srgb, var(--accent) 25%, transparent)" : "color-mix(in srgb, var(--green) 25%, transparent)"}`,
                      }}>
                        {u.isDefault ? "Mặc định" : "Supabase"}
                      </span>
                    </td>
                    <td style={{ ...TD, textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        {!u.isDefault && (
                          <button onClick={() => openEdit(u)} style={BTN_SETTING}>
                            Phân quyền
                          </button>
                        )}
                        <button onClick={() => { setResetTarget(u.u); setResetPw(""); setResetPw2(""); setResetErr(""); }} style={BTN_EDIT}>
                          Đổi MK
                        </button>
                        {!u.isDefault && (
                          <button onClick={() => handleDelete(u.u)} style={BTN_DEL}>
                            Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ ...TD, textAlign: "center", color: "var(--text-faint)", padding: 32 }}>
                    Không tìm thấy tài khoản nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit permissions */}
      {editTarget && (
        <div className="card" style={{ padding: "20px", marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-light)", marginBottom: 14 }}>
            Phân quyền cho @{editTarget}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={editAdmin}
                onChange={(e) => setEditAdmin(e.target.checked)}
                style={{ accentColor: "var(--amber)", width: 16, height: 16 }}
              />
              <span style={{ fontSize: 13, fontWeight: 600, color: editAdmin ? "var(--amber)" : "var(--text-dim)" }}>
                Quyền Admin (xem tất cả trang, quản trị hệ thống)
              </span>
            </label>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-dim)", marginBottom: 8 }}>Trang được truy cập:</div>
              <RoutesPicker value={editRoutes} onChange={setEditRoutes} />
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button onClick={handleEditSave} style={{
                padding: "8px 16px", border: "none", borderRadius: 8,
                background: "var(--accent-solid)", color: "#fff",
                fontSize: 12.5, fontWeight: 700, cursor: "pointer",
              }}>Lưu</button>
              <button onClick={() => setEditTarget(null)} style={{
                padding: "8px 16px", border: "1px solid var(--border)",
                background: "transparent", color: "var(--text-dim)", borderRadius: 8,
                fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              }}>Hủy</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset password */}
      {resetTarget && (
        <div className="card" style={{ padding: "20px", marginBottom: 24 }}>
          <form onSubmit={handleResetSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-light)" }}>
              Đổi mật khẩu cho @{resetTarget}
            </div>
            <input type="password" value={resetPw} onChange={(e) => setResetPw(e.target.value)} placeholder="Mật khẩu mới (min 6 ký tự)" style={{ ...INPUT, }} autoFocus />
            <input type="password" value={resetPw2} onChange={(e) => setResetPw2(e.target.value)} placeholder="Nhập lại mật khẩu mới" style={{ ...INPUT, }} />
            {resetErr && <div style={{ fontSize: 12, color: "var(--red)" }}>{resetErr}</div>}
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit" style={{
                padding: "8px 16px", border: "none", borderRadius: 8,
                background: "var(--accent-solid)", color: "#fff",
                fontSize: 12.5, fontWeight: 700, cursor: "pointer",
              }}>Xác nhận</button>
              <button type="button" onClick={() => setResetTarget(null)} style={{
                padding: "8px 16px", border: "1px solid var(--border)",
                background: "transparent", color: "var(--text-dim)", borderRadius: 8,
                fontSize: 12.5, fontWeight: 600, cursor: "pointer",
              }}>Hủy</button>
            </div>
          </form>
        </div>
      )}

      {/* Create new user */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--border-soft)",
          fontSize: 13, fontWeight: 700,
        }}>
          Tạo tài khoản mới
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "20px 20px 24px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Họ và tên" style={INPUT} />
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Chức vụ / Phòng ban" style={INPUT} />
          </div>
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Tên đăng nhập (chữ thường, không dấu)" style={INPUT} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu (min 6 ký tự)" style={{ ...INPUT, }} />
            <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} placeholder="Nhập lại mật khẩu" style={{ ...INPUT, }} />
          </div>

          <div style={{
            padding: "14px 16px", borderRadius: 10,
            background: "var(--surface-hover)", border: "1px solid var(--border-soft)",
            display: "flex", flexDirection: "column", gap: 12,
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dim)", }}>
              Phân quyền
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={newIsAdmin}
                onChange={(e) => setNewIsAdmin(e.target.checked)}
                style={{ accentColor: "var(--amber)", width: 16, height: 16 }}
              />
              <span style={{ fontSize: 13, fontWeight: 600, color: newIsAdmin ? "var(--amber)" : "var(--text-dim)" }}>
                Quyền Admin
              </span>
            </label>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-dim)", marginBottom: 6 }}>Trang được truy cập:</div>
              <RoutesPicker value={newRoutes} onChange={setNewRoutes} />
            </div>
          </div>

          {error && (
            <div style={{ fontSize: 12.5, color: "var(--red)", background: "color-mix(in srgb, var(--red) 9%, transparent)", border: "1px solid color-mix(in srgb, var(--red) 20%, transparent)", borderRadius: 8, padding: "9px 12px" }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: 4, padding: "11px 16px", border: "none", borderRadius: 10,
              background: loading ? "var(--text-faint)" : "var(--accent-solid)", color: "#fff",
              fontSize: 13.5, fontWeight: 700, cursor: loading ? "default" : "pointer",
              boxShadow: loading ? "none" : "0 6px 20px color-mix(in srgb, var(--accent) 30%, transparent)",
            }}
          >
            {loading ? "Đang tạo..." : "+ Tạo tài khoản"}
          </button>
        </form>
      </div>

      <div style={{ fontSize: 12, color: "var(--text-faint)", textAlign: "center", marginTop: 16 }}>
        Tài khoản được lưu trên Supabase và đồng bộ trên mọi thiết bị. Tài khoản mặc định chỉ có thể đổi mật khẩu.
      </div>

      <div
        style={{
          marginTop: 24, padding: "14px 18px", borderRadius: 12,
          background: "var(--surface-hover)", border: "1px solid var(--border-soft)",
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "var(--card-bg)",
            border: "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-soft)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "var(--accent-light)" }}>
              Galaxy Pay Dashboard v2.0
            </div>
            <div style={{ fontSize: 12, color: "var(--text-faint)" }}>
              Cập nhật: 30/07/2026 · Cloudflare Workers + Supabase
            </div>
          </div>
        </div>
        <div style={{
          padding: "4px 10px", borderRadius: 6, fontSize: 11.5, fontWeight: 600,
          background: "color-mix(in srgb, var(--green) 10%, transparent)", color: "var(--green)",
          border: "1px solid color-mix(in srgb, var(--green) 20%, transparent)", whiteSpace: "nowrap",
        }}>
          Stable
        </div>
      </div>
    </>
  );
}

const TH = {
  padding: "10px 14px",
  textAlign: "left",
  fontSize: 12,
  fontWeight: 700,
  color: "var(--text-dim)",
};

const TD = { padding: "10px 14px" };

const BTN_EDIT = {
  padding: "5px 10px",
  border: "1px solid color-mix(in srgb, var(--accent) 30%, transparent)",
  background: "color-mix(in srgb, var(--accent) 10%, transparent)",
  color: "var(--accent-light)",
  borderRadius: 7,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const BTN_SETTING = {
  padding: "5px 10px",
  border: "1px solid color-mix(in srgb, var(--amber) 30%, transparent)",
  background: "color-mix(in srgb, var(--amber) 8%, transparent)",
  color: "var(--amber)",
  borderRadius: 7,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const BTN_DEL = {
  padding: "5px 10px",
  border: "1px solid color-mix(in srgb, var(--red) 30%, transparent)",
  background: "color-mix(in srgb, var(--red) 8%, transparent)",
  color: "var(--red)",
  borderRadius: 7,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};
