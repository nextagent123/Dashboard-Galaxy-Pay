"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FLOW_BY_KEY, STATUSES, goliveMonth } from "@/lib/dauvao2027/data";
import { StatusDot } from "./ui";
import FlowMap, { mapHeight } from "./FlowMap";
import { inputTip } from "./inputTip";

const MAP_MIN = 1120; // bề ngang nhỏ nhất để sơ đồ không bị cắt chữ
const MAP_MAX = 1760;
const BOARD_W = 1360;
const ROW = 42;
const SMALL = "(max-width: 1080px)";

function buildSlides(items) {
  const nh = items.filter((x) => x.flow === "nh");
  const rest = items.filter((x) => x.flow !== "nh");
  const restFlows = new Set(rest.map((x) => x.flow));
  return [
    nh.length && { key: "nh", tab: "Qua ngân hàng", title: "Đường đi của dòng tiền qua ngân hàng", items: nh, heads: false },
    rest.length && {
      key: "tt",
      tab: restFlows.size > 1 ? "Trực tiếp và Payment Hub" : FLOW_BY_KEY[rest[0].flow].label,
      title: restFlows.size > 1 ? "Dòng tiền đi trực tiếp và qua Payment Hub quốc tế" : FLOW_BY_KEY[rest[0].flow].long,
      items: rest,
      heads: restFlows.size > 1,
    },
    items.length && { key: "lich", tab: "Lịch go-live", title: "Dự án đầu vào nào chạy vào tháng nào", items, board: true },
  ].filter(Boolean);
}

// Khung trình bày: mỗi trang một ý, chữ tự phóng theo màn hình, chỉ xem không sửa.
export default function FlowShow({ items, note, start, onClose }) {
  const slides = buildSlides(items);
  const [i, setI] = useState(() => Math.max(0, slides.findIndex((s) => s.key === start)));
  const [size, setSize] = useState(null);
  const [boardH, setBoardH] = useState(560);
  const [full, setFull] = useState(false);
  const frame = useRef(null);
  const area = useRef(null);
  const last = slides.length - 1;
  const at = Math.min(i, last);
  const s = slides[at];

  const go = useCallback((n) => setI(Math.min(Math.max(0, n), last)), [last]);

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
        const f = [...frame.current.querySelectorAll("button:not(:disabled)")].filter((b) => b.offsetParent);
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
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight, small: window.matchMedia(SMALL).matches }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const boardRef = useCallback((el) => {
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let style;
  if (size && !size.small && s) {
    const h = s.board ? boardH : mapHeight(s.items, { row: ROW, heads: s.heads });
    const scale = Math.min(size.h / h, size.w / (s.board ? BOARD_W : MAP_MIN), 2);
    const w = s.board ? BOARD_W : Math.min(size.w / scale, MAP_MAX);
    style = { width: w, height: h, transform: `translate(${(size.w - w * scale) / 2}px, ${Math.max(0, (size.h - h * scale) / 2)}px) scale(${scale})` };
  }

  return createPortal(
    <div className={`fs-bg ${full ? "full" : ""}`} onClick={(e) => e.target === e.currentTarget && close()}>
      <div ref={frame} className="fs" role="dialog" aria-modal="true" aria-label="Khung trình bày đầu vào 2027" tabIndex={-1}>
        <header className="fs-head">
          <div>
            <h2>{s?.title || "Quản lý đầu vào 2027"}</h2>
            <p>{s ? `${s.items.length} dự án đầu vào năm 2027${note ? `, đang lọc: ${note}` : ""}` : "Không có dự án nào khớp bộ lọc này."}</p>
          </div>
          {s && (
            <ul className="fs-legend">
              {STATUSES.map((st) => {
                const n = s.items.filter((x) => x.status === st.key).length;
                return n ? <li key={st.key}><StatusDot status={st.key} /><b>{n}</b> {st.label}</li> : null;
              })}
            </ul>
          )}
          <button type="button" className="fs-x" onClick={close} aria-label="Đóng khung trình bày">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        <div className="fs-area" ref={area}>
          {size && s && (
            <div key={s.key} className={`fs-stage ${s.board ? "board" : "map"}`} style={style}>
              {s.board ? <Board innerRef={boardRef} items={s.items} /> : <FlowMap items={s.items} row={ROW} heads={s.heads} />}
            </div>
          )}
        </div>

        <footer className="fs-foot">
          <div className="fs-tabs" role="group" aria-label="Chọn trang trình bày">
            {slides.map((x, n) => <button key={x.key} type="button" aria-pressed={n === at} onClick={() => go(n)}>{x.tab}</button>)}
          </div>
          <div className="fs-nav">
            {typeof document !== "undefined" && document.fullscreenEnabled && (
              <button type="button" className="k7-btn fs-fullbtn" onClick={toggleFull}>{full ? "Thu nhỏ" : "Toàn màn hình"}</button>
            )}
            <button type="button" className="k7-btn" onClick={() => go(at - 1)} disabled={at <= 0}>Trang trước</button>
            <button type="button" className="k7-btn primary" onClick={() => go(at + 1)} disabled={at >= last}>Trang sau</button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}

function Board({ items, innerRef }) {
  const months = [...new Set(items.map((x) => goliveMonth(x.golive)).filter(Boolean))].sort((a, b) => a - b);
  const cols = [
    { k: "run", t: "Đang chạy", list: items.filter((x) => x.golive === "2026") },
    ...months.map((m) => ({ k: m, t: `Tháng ${m}`, list: items.filter((x) => goliveMonth(x.golive) === m) })),
    { k: "none", t: "Chưa có mốc", list: items.filter((x) => !x.golive) },
  ].filter((c) => c.list.length);
  return (
    <div ref={innerRef} className="fs-board" style={{ "--n": cols.length }}>
      {cols.map((c) => (
        <section key={c.k} className={c.k === "none" ? "none" : ""}>
          <h3>{c.t} <span>{c.list.length}</span></h3>
          {c.list.map((x) => (
            <div key={x.id} className="fs-chip" {...inputTip(x)}>
              <b>{x.project}</b>
              <small><StatusDot status={x.status} /> {x.partner}</small>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
