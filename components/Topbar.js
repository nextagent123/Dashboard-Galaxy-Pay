"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { useVisibleNav } from "./Sidebar";
import Icon from "./ui/Icon";
import logo from "../public/galaxy-pay-logo.webp";

const THEME_KEY = "gpTheme";

function useTheme() {
  // The root layout already applied the saved theme before paint; mirror it here.
  const [theme, setTheme] = useState(() =>
    typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"
  );
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };
  return { theme, toggle };
}

const strip = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

function CommandPalette({ sections, onClose }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);

  const needle = strip(q.trim());
  const flat = sections.flatMap((s) =>
    s.items
      .filter((it) => !needle || strip(`${it.label} ${s.header}`).includes(needle))
      .map((it) => ({ ...it, group: s.header }))
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const go = (item) => {
    onClose();
    router.push(item.href);
  };

  const onKey = (e) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((v) => Math.min(v + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((v) => Math.max(v - 1, 0));
    } else if (e.key === "Enter" && flat[sel]) go(flat[sel]);
  };

  return (
    <div className="cmdk-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Tìm báo cáo">
        <div className="cmdk__input-row">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            className="cmdk__input"
            placeholder="Tìm báo cáo, ví dụ: pipeline, KPI, OTA…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={onKey}
            aria-label="Tìm báo cáo"
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmdk__list" role="listbox">
          {flat.length === 0 && <div className="cmdk__empty">Không tìm thấy báo cáo phù hợp.</div>}
          {flat.map((item, i) => {
            const header = i === 0 || flat[i - 1].group !== item.group ? <div className="cmdk__group">{item.group}</div> : null;
            return (
              <div key={item.href}>
                {header}
                <button
                  className="cmdk__item"
                  role="option"
                  aria-selected={i === sel}
                  onMouseEnter={() => setSel(i)}
                  onClick={() => go(item)}
                >
                  <Icon paths={item.icon} size={17} />
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>
        <div className="cmdk__foot">
          <span><span className="kbd">↑</span> <span className="kbd">↓</span> di chuyển</span>
          <span><span className="kbd">Enter</span> mở báo cáo</span>
        </div>
      </div>
    </div>
  );
}

export default function Topbar({ onMenu, sidebarHidden, onShowSidebar }) {
  const pathname = usePathname();
  const { user, isAdmin, openUserAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const sections = useVisibleNav();
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  let current = null;
  for (const s of sections) {
    const item = s.items.find((it) => it.href === pathname);
    if (item) {
      current = { section: s.header, label: item.label };
      break;
    }
  }

  if (!user) return null;
  const sectionLabel = current ? current.section.charAt(0) + current.section.slice(1).toLowerCase() : "Galaxy Pay";

  return (
    <>
      <header className="topbar">
        <button className="icon-btn topbar__menu" onClick={onMenu} aria-label="Mở menu">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>
        <Image className="topbar__logo" src={logo} alt="Galaxy Pay" width={92} height={23} style={{ width: 92, height: "auto", flexShrink: 0 }} priority />

        {sidebarHidden && (
          <button className="icon-btn sidebar-desktop-toggle" onClick={onShowSidebar} aria-label="Mở thanh điều hướng" title="Mở thanh điều hướng">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d="M13 10l2 2-2 2" />
            </svg>
          </button>
        )}
        <div className="topbar__crumbs">
          <span>{sectionLabel}</span>
          {current && (
            <>
              <span className="sep" aria-hidden="true">/</span>
              <strong>{current.label}</strong>
            </>
          )}
        </div>

        <div className="topbar__spacer" />

        <button className="topbar__search" onClick={() => setPaletteOpen(true)} aria-label="Tìm báo cáo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <span className="topbar__search-label">Tìm báo cáo…</span>
          <span className="kbd">Ctrl K</span>
        </button>

        <div className="topbar__actions">
          {isAdmin && (
            <button className="icon-btn topbar__admin" onClick={openUserAdmin} aria-label="Quản lý tài khoản" title="Quản lý tài khoản">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" /><path d="M19 8v6M16 11h6" />
              </svg>
            </button>
          )}
          <button
            className="icon-btn"
            onClick={toggle}
            aria-label={theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
            title={theme === "dark" ? "Giao diện sáng" : "Giao diện tối"}
          >
            {theme === "dark" ? (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            )}
          </button>

          <div className="topbar__user">
            <div className="topbar__avatar" aria-hidden="true">{user.ini}</div>
            <div className="topbar__user-text" style={{ minWidth: 0 }}>
              <div className="topbar__user-name">{user.name}</div>
              <div className="topbar__user-role">{user.role}</div>
            </div>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Đăng xuất" title="Đăng xuất">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" />
            </svg>
          </button>
        </div>
      </header>
      {paletteOpen && <CommandPalette sections={sections} onClose={() => setPaletteOpen(false)} />}
    </>
  );
}
