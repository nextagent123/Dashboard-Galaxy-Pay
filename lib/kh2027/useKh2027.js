"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { loadSession } from "@/lib/auth";
import { getProjects, todayISO } from "./calc";
import { can, rolesOf } from "./perm";

// Một bản state dùng chung giữa các trang trong module (tránh tải lại khi chuyển tab).
let cache = null;
const listeners = new Set();
function publish(next) {
  cache = next;
  listeners.forEach((fn) => fn(next));
}

async function fetchState() {
  try {
    const res = await fetch("/api/kh2027", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Không tải được dữ liệu");
    return { ok: true, state: json.state, today: json.today };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export function useKh2027() {
  const { user, allUsers } = useAuth();
  const [data, setData] = useState(cache);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState("");

  useEffect(() => {
    listeners.add(setData);
    return () => listeners.delete(setData);
  }, []);

  const apply = useCallback((r) => {
    if (r.ok) {
      publish({ state: r.state, today: r.today });
      setError("");
    } else {
      setError(r.error);
      if (!cache) publish({ state: { plans: {}, roles: {}, locks: {}, projects: {} }, today: todayISO(), offline: true });
    }
    setLoading(false);
  }, []);

  const reload = useCallback(() => fetchState().then(apply), [apply]);

  useEffect(() => {
    let alive = true;
    fetchState().then((r) => alive && apply(r));
    return () => {
      alive = false;
    };
  }, [apply]);

  const act = useCallback(async (action, payload = {}) => {
    const auth = loadSession();
    const res = await fetch("/api/kh2027", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auth, action, ...payload }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Lưu không thành công");
    publish({ state: json.state, today: json.today });
    return json;
  }, []);

  const state = data?.state || null;
  const today = data?.today || todayISO();
  const projects = state ? getProjects(state) : [];

  return {
    loading,
    error,
    state,
    today,
    projects,
    user,
    allUsers,
    roles: rolesOf(state, user),
    can: (action, ma) => can(state, user, action, ma),
    act,
    reload,
  };
}
