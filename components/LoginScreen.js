"use client";

import { useState } from "react";
import Image from "next/image";
import { useAuth } from "./AuthProvider";
import logo from "../public/galaxy-pay-logo.webp";

export default function LoginScreen() {
  const { login } = useAuth();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    const res = await login(u, p);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setP("");
    }
  }

  return (
    <div className="login">
      <aside className="login__brand" aria-hidden="true">
        {/* Các nét chồng của chữ GALAXY trong logo, phóng lớn */}
        <svg className="login__strokes" viewBox="0 0 700 860" preserveAspectRatio="xMaxYMin slice" fill="none" strokeLinecap="round" strokeWidth="104">
          <path d="M250 330 370 40" stroke="#00bf96" />
          <path d="M370 40 490 330" stroke="#3a62d0" />
          <path d="M690 400 560 90" stroke="#00a0e9" />
          <path d="M490 330 600 60" stroke="#ff7a00" />
        </svg>
        <div className="login__brand-inner">
          <h1 className="login__headline">Toàn cảnh kinh doanh, rõ ràng trong một màn hình.</h1>
          <ul className="login__points">
            <li>GMV, doanh thu, lợi nhuận theo tháng, quý, năm</li>
            <li>KPI khối, KPI cá nhân và Sale Pipeline</li>
            <li>Trợ lý AI hỏi đáp số liệu ngay trên dashboard</li>
          </ul>
        </div>
      </aside>

      <main className="login__main">
        <form onSubmit={handleSubmit} className="login__form">
          <Image src={logo} alt="Galaxy Pay" width={156} height={39} style={{ width: 156, height: "auto", display: "block" }} priority />
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 600, letterSpacing: -0.5, color: "var(--text)" }}>Đăng nhập</h2>
            <p style={{ fontSize: 14, color: "var(--text-faint)", marginTop: 6 }}>Xem báo cáo Khối Kinh doanh Galaxy Pay</p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <label className="field">
              <span className="field__label">Tài khoản</span>
              <input
                className="field__input"
                type="text"
                value={u}
                onChange={(e) => { setU(e.target.value); setError(""); }}
                autoFocus
                autoComplete="username"
                placeholder="vd: taicv"
              />
            </label>
            <label className="field">
              <span className="field__label">Mật khẩu</span>
              <input
                className="field__input"
                type="password"
                value={p}
                onChange={(e) => { setP(e.target.value); setError(""); }}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
              />
            </label>

            {error && (
              <div role="alert" className="login__error">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" />
                </svg>
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </div>

          <p className="login__foot">
            Nội bộ Galaxy Pay · Không chia sẻ tài khoản.<br />
            Cần cấp tài khoản? Liên hệ admin Khối Kinh doanh.
          </p>
        </form>
      </main>
    </div>
  );
}
