"use client";

import { useEffect } from "react";
import { AuthProvider, useAuth } from "@/components/AuthProvider";
import LoginScreen from "@/components/LoginScreen";

// Chỉ quay về trang trong web này, không nhận địa chỉ lạ.
function nextPath() {
  const to = new URLSearchParams(window.location.search).get("next") || "/";
  try {
    const url = new URL(to, window.location.origin);
    return url.origin === window.location.origin && url.pathname !== "/login" ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}

function Door() {
  const { ready, user } = useAuth();
  useEffect(() => {
    if (user) window.location.replace(nextPath());
  }, [user]);
  if (!ready || user) return null;
  return <LoginScreen />;
}

export default function LoginPage() {
  return (
    <AuthProvider door>
      <Door />
    </AuthProvider>
  );
}
