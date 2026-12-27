"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

// Khung thông số khi rê chuột, dùng chung cho mọi cột, thanh, ô, đường.
// Gắn vào phần tử bằng {...tip({ t: "Tiêu đề", rows: [["Nhãn", "Giá trị"]], s: "Ghi chú" })}.
// Điện thoại: chạm để xem; nếu phần tử nằm trong liên kết thì chạm lần nữa để mở.
export function tip(data) {
  return { "data-tip": JSON.stringify({ ...data, rows: (data.rows || []).filter(Boolean) }) };
}

export default function HoverTip() {
  const [now, setNow] = useState(null); // { d, x, y }
  const box = useRef(null);

  useEffect(() => {
    let el = null;
    let block = false;
    let byFocus = false; // khung mở bằng phím Tab thì rời focus mới đóng
    const hide = () => {
      el = null;
      setNow(null);
    };
    const show = (node, x, y, focused = false) => {
      byFocus = focused;
      if (node !== el) {
        el = node;
        try {
          const r = node.getBoundingClientRect();
          // Thẻ lớn: đặt khung sang bên cạnh để không che nội dung thẻ.
          const side = r.width > 120 && r.width < 420 && r.height > 80 && r.height < 320 ? { l: r.left, r: r.right } : null;
          setNow({ d: JSON.parse(node.dataset.tip), x, y, side });
        } catch {
          hide();
        }
      } else setNow((v) => (v ? { ...v, x, y } : v));
    };
    const find = (e) => (e.target instanceof Element ? e.target.closest("[data-tip]") : null);
    const move = (e) => {
      if (e.pointerType === "touch" || e.buttons) return;
      const n = find(e);
      if (n) show(n, e.clientX, e.clientY);
      else if (el) hide();
    };
    const down = (e) => {
      if (e.pointerType !== "touch") return hide();
      const n = find(e);
      block = !!n && n !== el && !!n.closest("a");
      if (n) show(n, e.clientX, e.clientY);
      else hide();
    };
    const click = (e) => {
      if (!block) return;
      block = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const focus = (e) => {
      const n = find(e);
      if (!n || !n.matches(":focus-visible")) return;
      const r = n.getBoundingClientRect();
      show(n, r.left + r.width / 2, r.top, true);
    };
    const key = (e) => e.key === "Escape" && hide();
    const on = [["pointermove", move], ["pointerdown", down], ["click", click], ["focusin", focus], ["focusout", () => byFocus && hide()], ["scroll", hide], ["dragstart", hide], ["keydown", key]];
    on.forEach(([k, f]) => document.addEventListener(k, f, true));
    document.documentElement.addEventListener("mouseleave", hide);
    return () => {
      on.forEach(([k, f]) => document.removeEventListener(k, f, true));
      document.documentElement.removeEventListener("mouseleave", hide);
    };
  }, []);

  // Đặt khung phía trên con trỏ, tự lật xuống và không tràn mép màn hình.
  useLayoutEffect(() => {
    const b = box.current;
    if (!b || !now) return;
    const w = b.offsetWidth;
    const h = b.offsetHeight;
    const { side } = now;
    if (side && (side.r + w + 18 < window.innerWidth || side.l - w - 18 > 0)) {
      const sx = side.r + w + 18 < window.innerWidth ? side.r + 10 : side.l - w - 10;
      const sy = Math.min(Math.max(8, now.y - h / 2), window.innerHeight - h - 8);
      b.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
      return;
    }
    const x = Math.min(Math.max(8, now.x - w / 2), window.innerWidth - w - 8);
    const y = now.y - h - 16 < 8 ? now.y + 22 : now.y - h - 16;
    b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }, [now]);

  if (!now) return null;
  const { t, s, rows, list, c } = now.d;
  return (
    <div ref={box} className="tip" role="tooltip">
      <div className="tip__in">
        {t && <div className="tip__t">{c && <i style={{ background: c }} />}{t}</div>}
        {rows.length > 0 && (
          <dl>
            {rows.map(([l, v, tone], i) => (
              <div key={i}><dt>{l}</dt><dd className={tone || ""}>{v}</dd></div>
            ))}
          </dl>
        )}
        {list?.length > 0 && <ul>{list.map((x, i) => <li key={i}>{x}</li>)}</ul>}
        {s && <p>{s}</p>}
      </div>
    </div>
  );
}
