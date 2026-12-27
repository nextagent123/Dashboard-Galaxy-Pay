"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const wide = () => window.matchMedia("(min-width: 1025px)");
const subscribe = (cb) => {
  const m = wide();
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const slot = () => (wide().matches ? document.getElementById("topbar-title") : null);

// Tên trang nằm trên thanh đầu trang; màn hình hẹp thì nằm ở đầu nội dung.
export default function PageTitle({ children }) {
  const el = useSyncExternalStore(subscribe, slot, () => null);
  const h = <h1 className="page-title">{children}</h1>;
  return el ? createPortal(h, el) : h;
}
