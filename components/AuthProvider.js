"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { clearOldSession, initialsFromName } from "@/lib/auth";

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

// Gọi API tài khoản; trả về { ok, data, error }.
async function call(url, method, body) {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { ok: res.ok, data, error: data.error || (res.ok ? null : "Có lỗi, vui lòng thử lại.") };
  } catch (e) {
    return { ok: false, data: {}, error: "Lỗi kết nối: " + e.message };
  }
}

const logLogin = (type) => call("/api/auth/login-log", "POST", { type });
const JUST_IN = "gpJustIn"; // vừa đăng nhập ở /login: đã ghi nhật ký, trang sau không ghi thêm

function takeJustIn() {
  try {
    const v = sessionStorage.getItem(JUST_IN);
    sessionStorage.removeItem(JUST_IN);
    return !!v;
  } catch {
    return false;
  }
}

// door: dùng ở trang đăng nhập, chỉ nhận người rồi chuyển vào trong.
export function AuthProvider({ children, door = false }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [showUserAdmin, setShowUserAdmin] = useState(false);

  const fetchUsers = useCallback(async () => {
    const { ok, data } = await call("/api/users", "GET");
    if (ok) setAllUsers(data.users);
  }, []);

  useEffect(() => {
    async function init() {
      clearOldSession();
      const { data } = await call("/api/auth/session", "GET");
      if (data.user) {
        setUser(data.user);
        if (!door) {
          fetchUsers();
          if (!takeJustIn()) logLogin("session");
        }
      }
      setReady(true);
    }
    init();
  }, [fetchUsers, door]);

  const isAdmin = !!(user && user.isAdmin);
  const allowedRoutes = user?.allowedRoutes || null;

  async function login(username, password) {
    const u = (username || "").trim().toLowerCase();
    const p = password || "";
    if (!u || !p) return { ok: false, error: "Vui lòng nhập tài khoản và mật khẩu." };
    const { ok, data, error } = await call("/api/auth/login", "POST", { username: u, password: p });
    if (!ok) return { ok: false, error };
    await logLogin("login");
    try {
      sessionStorage.setItem(JUST_IN, "1");
    } catch {}
    setUser(data.user);
    return { ok: true };
  }

  async function logout() {
    await call("/api/auth/logout", "POST");
    setUser(null);
    setAllUsers([]);
  }

  async function signup({ name, role, username, password, password2, isAdmin: adm, allowedRoutes: routes }) {
    const n = (name || "").trim();
    const r = (role || "").trim() || "Nhân viên";
    const u = (username || "").trim().toLowerCase();
    const p = password || "";
    const p2 = password2 || "";
    if (!n) return { ok: false, error: "Vui lòng nhập họ và tên." };
    if (!u || !/^[a-z0-9_.-]{3,}$/.test(u))
      return { ok: false, error: "Tên đăng nhập tối thiểu 3 ký tự, chỉ chữ thường/số/._-" };
    if (p.length < 6) return { ok: false, error: "Mật khẩu tối thiểu 6 ký tự." };
    if (p !== p2) return { ok: false, error: "Mật khẩu nhập lại không khớp." };

    const { ok, error } = await call("/api/users", "POST", {
      username: u,
      password: p,
      name: n,
      role: r,
      initials: initialsFromName(n),
      isAdmin: !!adm,
      allowedRoutes: routes || null,
    });
    if (!ok) return { ok: false, error };
    await fetchUsers();
    return { ok: true, message: "Đã tạo tài khoản @" + u };
  }

  // Ba hàm dưới trả về null khi xong, hoặc câu báo lỗi.
  async function change(method, body) {
    const { ok, error } = await call("/api/users", method, body);
    if (!ok) return error;
    await fetchUsers();
    return null;
  }
  const deleteUser = (username) => change("DELETE", { username });
  const resetPassword = (username, password) => change("PATCH", { username, password });
  const updateUser = (username, updates) => change("PATCH", { username, ...updates });

  const value = {
    ready,
    user,
    isAdmin,
    allowedRoutes,
    allUsers,
    login,
    logout,
    signup,
    deleteUser,
    resetPassword,
    updateUser,
    showUserAdmin,
    openUserAdmin: () => setShowUserAdmin(true),
    closeUserAdmin: () => setShowUserAdmin(false),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
