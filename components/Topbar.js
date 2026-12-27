"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { isOn, useVisibleNav } from "./Sidebar";
import Icon from "./ui/Icon";
import PageShow, { canShow } from "./show/PageShow";
import logo from "../public/galaxy-pay-logo.webp";

const THEME_KEY = "gpTheme";

const THEME_OPTIONS = [
  { value: "light", label: "Sáng", swatch: ["#f3f3f1", "#ffffff"] },
  { value: "dark", label: "Tối", swatch: ["#17181b", "#33353b"] },
  { value: "system", label: "Theo thiết bị", swatch: ["#f3f3f1", "#17181b"] },
];

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

function readPref() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "dark" || v === "system" ? v : "light";
  } catch {
    return "light";
  }
}

function useTheme() {
  // The root layout already applied the saved theme before paint; mirror it here.
  const [pref, setPref] = useState(() => (typeof window === "undefined" ? "light" : readPref()));
  const [resolved, setResolved] = useState(() =>
    typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"
  );

  useEffect(() => {
    if (pref !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      const next = mq.matches ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      setResolved(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [pref]);

  const choose = (value) => {
    const next = value === "system" ? (systemDark() ? "dark" : "light") : value;
    document.documentElement.setAttribute("data-theme", next);
    setPref(value);
    setResolved(next);
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch {}
  };
  return { pref, resolved, choose };
}

const SunIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const MoonIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);
const DeviceIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />
  </svg>
);

function ThemeMenu() {
  const { pref, resolved, choose } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = THEME_OPTIONS.find((o) => o.value === pref)?.label || "Sáng";
  return (
    <div className="theme-menu" ref={ref}>
      <button
        className="icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Giao diện: ${label}`}
        title={`Giao diện: ${label}`}
      >
        {pref === "system" ? <DeviceIcon /> : resolved === "dark" ? <MoonIcon /> : <SunIcon />}
      </button>
      {open && (
        <div className="theme-menu__pop" role="menu" aria-label="Chọn giao diện">
          <div className="theme-menu__title">Giao diện</div>
          {THEME_OPTIONS.map((o) => (
            <button
              key={o.value}
              className="theme-menu__item"
              role="menuitemradio"
              aria-checked={pref === o.value}
              onClick={() => {
                choose(o.value);
                setOpen(false);
              }}
            >
              <span className="theme-menu__swatch" aria-hidden="true">
                <span style={{ background: o.swatch[0] }} />
                <span style={{ background: o.swatch[1] }} />
              </span>
              {o.label}
              {pref === o.value && (
                <svg className="theme-menu__check" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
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
  const sections = useVisibleNav();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [showOn, setShowOn] = useState(""); // đường dẫn trang đang trình chiếu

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
    const item = s.items.find((it) => isOn(pathname, it));
    if (item) {
      current = { section: s.header, label: item.label };
      break;
    }
  }

  if (!user) return null;
  const sectionLabel = current ? current.section : "Galaxy Pay";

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
        <div className="topbar__head">
          <div className="topbar__crumbs">
            <span>{sectionLabel}</span>
          </div>
          <div id="topbar-title" />
          {/* Trang tự vẽ phần đầu riêng thì dùng tên trong menu. */}
          {current && <strong className="topbar__name">{current.label}</strong>}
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
          {canShow(pathname) && (
            <button className="topbar__show" onClick={() => setShowOn(pathname)} aria-label="Trình chiếu báo cáo này" title="Trình chiếu báo cáo này">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 4h18M4.5 4v11.5h15V4M12 15.5v4M8.5 20h7" /><path d="M10.5 7.5V12l3.7-2.25z" />
              </svg>
              <span>Trình chiếu</span>
            </button>
          )}
          {isAdmin && (
            <button className="icon-btn topbar__admin" onClick={openUserAdmin} aria-label="Quản lý tài khoản" title="Quản lý tài khoản">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" /><path d="M19 8v6M16 11h6" />
              </svg>
            </button>
          )}
          <ThemeMenu />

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
      {showOn && showOn === pathname && <PageShow name={current?.label || "Báo cáo"} section={sectionLabel} onClose={() => setShowOn("")} />}
      {paletteOpen && <CommandPalette sections={sections} onClose={() => setPaletteOpen(false)} />}
    </>
  );
}
