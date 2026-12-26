"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/lib/nav";
import Icon from "./ui/Icon";
import { useAuth } from "./AuthProvider";
import logo from "../public/galaxy-pay-logo.webp";

export function useVisibleNav() {
  const { isAdmin, allowedRoutes } = useAuth();
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => {
      if (item.adminOnly && !isAdmin) return false;
      if (allowedRoutes && !allowedRoutes.includes(item.href)) return false;
      return true;
    }),
  })).filter((section) => section.items.length > 0);
}

const OPEN_KEY = "gpNavOpen";

function readToggled() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY)) || {};
  } catch {
    return {};
  }
}

const Chevron = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export default function Sidebar({ desktopHidden, onDesktopToggle, mobileOpen, onMobileClose }) {
  const pathname = usePathname();
  const sections = useVisibleNav();
  // Chỉ mở sẵn nhóm chứa trang đang xem; nhóm anh/chị tự mở hoặc đóng thì được ghi nhớ.
  const [toggled, setToggled] = useState(readToggled);
  const navRef = useRef(null);

  const toggleSection = (header, isOpen) => {
    const next = { ...toggled, [header]: !isOpen };
    setToggled(next);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(next));
    } catch {}
  };

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  const cls = ["sidebar"];
  if (mobileOpen) cls.push("sidebar--open");
  if (desktopHidden) cls.push("sidebar--hidden");

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onMobileClose} />}

      <aside className={cls.join(" ")} aria-label="Điều hướng báo cáo">
        <div className="sidebar__brand">
          <div>
            <Image src={logo} alt="Galaxy Pay" width={148} height={37} style={{ width: 148, height: "auto", display: "block" }} priority />
            <div className="sidebar__brand-sub">Báo cáo Khối Kinh doanh</div>
          </div>
          <button onClick={onDesktopToggle} className="icon-btn icon-btn--sm sidebar-desktop-toggle" aria-label="Thu gọn thanh điều hướng" title="Thu gọn">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /><path d="M15 10l-2 2 2 2" />
            </svg>
          </button>
          <button className="icon-btn icon-btn--sm sidebar-close-btn" onClick={onMobileClose} aria-label="Đóng menu">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className="sidebar__nav" ref={navRef}>
          {sections.map((section) => {
            const hasActive = section.items.some((item) => isOn(pathname, item.href));
            const isOpen = toggled[section.header] ?? (hasActive || section === sections[0]);
            return (
              <div key={section.header} className="nav-section">
                <button
                  className={hasActive ? "nav-section__btn nav-section__btn--active" : "nav-section__btn"}
                  onClick={() => toggleSection(section.header, isOpen)}
                  aria-expanded={isOpen}
                >
                  <span>{section.header}</span>
                  <Chevron />
                </button>
                {isOpen && (
                  <div className="nav-section__items">
                    {section.items.map((item) => {
                      const active = isOn(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={active ? "nav-item nav-item--active" : "nav-item"}
                          aria-current={active ? "page" : undefined}
                          onClick={onMobileClose}
                        >
                          <Icon paths={item.icon} size={17} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

      </aside>
    </>
  );
}

function isOn(pathname, href) {
  if (pathname === href) return true;
  // Trang nhóm chi tiết (/kh2027/nhom/...) vẫn sáng mục "Kế hoạch theo nhóm".
  return href === "/kh2027/nhom" && pathname.startsWith(href + "/");
}
