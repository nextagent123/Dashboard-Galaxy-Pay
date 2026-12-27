"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ShowFrame from "./ShowFrame";
import { collectSlides, drawSlide } from "./slides";

// Đầu vào 2027 đã có khung riêng; trang quản trị, trang nhúng web khác và trang chưa có số liệu thì không chiếu.
const SKIP = ["/kh2027/dau-vao", "/kh2027/phan-quyen", "/kh2027/nhap-so", "/quan-tri", "/login-report", "/merchant-onboarding", "/hello-vietnam", "/bhxh"];
export const canShow = (path) => !SKIP.some((p) => path === p || path.startsWith(p + "/"));

// Trình chiếu đúng nội dung đang hiển thị trên trang (giữ bộ lọc, kỳ xem đã chọn), chỉ xem không sửa.
export default function PageShow({ name, section, onClose }) {
  const [deck, setDeck] = useState(null);
  const [i, setI] = useState(0);

  const measure = useCallback((size) => setDeck(collectSlides(document.querySelector(".app-shell > .main-content"), size)), []);
  const slides = deck?.slides || [];
  const at = Math.min(i, Math.max(0, slides.length - 1));
  const s = slides[at];

  return (
    <ShowFrame
      className="page"
      label={`Trình chiếu ${name}`}
      title={s?.title || deck?.title || name}
      sub={s?.title ? deck.title || name : deck?.sub || section}
      tabs={slides.map((x) => x.tab)}
      count
      at={at}
      onGo={setI}
      onClose={onClose}
      onSize={measure}
    >
      {(size) => (s ? <Slide key={at} slide={s} width={deck.width} size={size} /> : deck && <div className="fs-empty">Trang này chưa có nội dung để trình chiếu.</div>)}
    </ShowFrame>
  );
}

function Slide({ slide, width, size }) {
  const box = useRef(null);
  const page = useRef(null);

  useEffect(() => {
    const el = page.current;
    const clear = drawSlide(el, slide);
    const h = el.offsetHeight;
    const wide = size.w / width;
    const fit = Math.min(size.h / h, wide, 2);
    // Nội dung quá dài thì giữ chữ đủ lớn và cuộn xuống, không thu nhỏ hết cỡ.
    const scale = fit < 0.8 ? Math.min(wide, 1.25) : fit;
    el.style.transform = `translate(${Math.max(0, (size.w - width * scale) / 2)}px, ${Math.max(0, (size.h - h * scale) / 2)}px) scale(${scale})`;
    box.current.style.height = `${Math.max(size.h, h * scale)}px`;
    return clear;
  }, [slide, width, size]);

  return (
    <div ref={box} style={{ overflow: "hidden" }}>
      <div ref={page} className="fs-page main-content fs-copy" style={{ width }} onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); }} />
    </div>
  );
}
