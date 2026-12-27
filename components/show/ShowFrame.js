"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./show.css";

const SMALL = "(max-width: 1080px)";

// Khung trình chiếu: đầu khung, vùng nội dung, chọn trang, phím mũi tên, toàn màn hình.
// children nhận kích thước vùng nội dung { w, h, small } để tự phóng chữ theo màn hình.
export default function ShowFrame({ label, title, sub, legend, tabs, at, onGo, onClose, onSize, className = "", count = false, children }) {
  const [size, setSize] = useState(null);
  const [full, setFull] = useState(false);
  const frame = useRef(null);
  const area = useRef(null);
  const tabRow = useRef(null);
  const last = tabs.length - 1;

  const go = useCallback((n) => onGo(Math.min(Math.max(0, n), last)), [last, onGo]);

  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onClose();
  }, [onClose]);

  const toggleFull = () => {
    // Phóng cả trang (không riêng khung) để khung thông số khi rê chuột vẫn hiện.
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    p?.catch(() => {});
  };

  useEffect(() => {
    const before = document.activeElement;
    frame.current?.focus();
    const onFull = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" || e.key === "PageDown") go(at + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") go(at - 1);
      else if (e.key === "Tab") {
        const f = [...frame.current.querySelectorAll("button:not(:disabled)")].filter((b) => b.offsetParent && b.tabIndex >= 0);
        const a = document.activeElement;
        if (e.shiftKey && (a === f[0] || a === frame.current)) f[f.length - 1]?.focus();
        else if (!e.shiftKey && a === f[f.length - 1]) f[0]?.focus();
        else return;
      } else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [at, go, close]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const next = { w: el.clientWidth, h: el.clientHeight, small: window.matchMedia(SMALL).matches };
      setSize(next);
      onSize?.(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onSize]);

  useEffect(() => {
    if (area.current) area.current.scrollTop = 0;
    const row = tabRow.current;
    const b = row?.children[at];
    if (b) row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2 });
  }, [at, last]);

  return createPortal(
    <div className={`fs-bg ${full ? "full" : ""}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div ref={frame} className={`fs ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <header className="fs-head">
          <div>
            <h2>{title}</h2>
            {sub && <p>{sub}</p>}
          </div>
          {legend}
          <button type="button" className="fs-x" onClick={close} aria-label="Đóng khung trình bày">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        <div className="fs-area" ref={area}>{size && children(size)}</div>

        <footer className="fs-foot">
          <div className="fs-tabs" ref={tabRow} role="group" aria-label="Chọn trang trình bày">
            {tabs.map((t, n) => <button key={n} type="button" aria-pressed={n === at} onClick={() => go(n)}>{t}</button>)}
          </div>
          <div className="fs-nav">
            {count && tabs.length > 0 && <span className="fs-count">{at + 1}/{tabs.length}</span>}
            {typeof document !== "undefined" && document.fullscreenEnabled && (
              <button type="button" className="fs-btn fs-fullbtn" onClick={toggleFull}>{full ? "Thu nhỏ" : "Toàn màn hình"}</button>
            )}
            <button type="button" className="fs-btn" onClick={() => go(at - 1)} disabled={at <= 0}>Trang trước</button>
            <button type="button" className="fs-btn primary" onClick={() => go(at + 1)} disabled={at >= last}>Trang sau</button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
