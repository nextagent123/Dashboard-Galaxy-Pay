"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { loadSession } from "@/lib/auth";
import { mergeItems } from "./data";

// Bản dữ liệu dùng chung giữa 3 trang của mục (tránh tải lại khi chuyển tab).
let cache = null;
const listeners = new Set();
function publish(next) {
  cache = next;
  listeners.forEach((fn) => fn(next));
}

async function fetchStore() {
  try {
    const res = await fetch("/api/dauvao2027", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Không tải được dữ liệu");
    return { ok: true, store: json.store };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

export function useDauVao() {
  const { user } = useAuth();
  const [store, setStore] = useState(cache);
  const [error, setError] = useState("");

  useEffect(() => {
    listeners.add(setStore);
    return () => listeners.delete(setStore);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchStore().then((r) => {
      if (!alive) return;
      if (r.ok) {
        publish(r.store);
        setError("");
      } else {
        setError(r.error);
        if (!cache) publish({ items: {}, hist: [] });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const update = useCallback(async (id, fields) => {
    const res = await fetch("/api/dauvao2027", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auth: loadSession(), id, fields }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Không lưu được");
    publish(json.store);
    return json.store;
  }, []);

  return { store, items: store ? mergeItems(store) : null, error, update, isAdmin: !!user?.isAdmin };
}
