"use client";

import { useCallback, useState } from "react";
import { FLOW_BY_KEY, STATUSES, goliveMonth } from "@/lib/dauvao2027/data";
import { StatusDot } from "./ui";
import FlowMap, { mapHeight } from "./FlowMap";
import { inputTip } from "./inputTip";
import ShowFrame from "@/components/show/ShowFrame";

const MAP_MIN = 1120; // bề ngang nhỏ nhất để sơ đồ không bị cắt chữ
const MAP_MAX = 1760;
const BOARD_W = 1360;
const ROW = 42;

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
  const [boardH, setBoardH] = useState(560);
  const last = slides.length - 1;
  const at = Math.min(i, last);
  const s = slides[at];

  const boardRef = useCallback((el) => {
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const styleOf = (size) => {
    if (size.small) return undefined;
    const h = s.board ? boardH : mapHeight(s.items, { row: ROW, heads: s.heads });
    const scale = Math.min(size.h / h, size.w / (s.board ? BOARD_W : MAP_MIN), 2);
    const w = s.board ? BOARD_W : Math.min(size.w / scale, MAP_MAX);
    return { width: w, height: h, transform: `translate(${(size.w - w * scale) / 2}px, ${Math.max(0, (size.h - h * scale) / 2)}px) scale(${scale})` };
  };

  return (
    <ShowFrame
      label="Khung trình bày đầu vào 2027"
      title={s?.title || "Quản lý đầu vào 2027"}
      sub={s ? `${s.items.length} dự án đầu vào năm 2027${note ? `, đang lọc: ${note}` : ""}` : "Không có dự án nào khớp bộ lọc này."}
      tabs={slides.map((x) => x.tab)}
      at={at}
      onGo={setI}
      onClose={onClose}
      legend={
        s && (
          <ul className="fs-legend">
            {STATUSES.map((st) => {
              const n = s.items.filter((x) => x.status === st.key).length;
              return n ? <li key={st.key}><StatusDot status={st.key} /><b>{n}</b> {st.label}</li> : null;
            })}
          </ul>
        )
      }
    >
      {(size) =>
        s && (
          <div key={s.key} className={`fs-stage ${s.board ? "board" : "map"}`} style={styleOf(size)}>
            {s.board ? <Board innerRef={boardRef} items={s.items} /> : <FlowMap items={s.items} row={ROW} heads={s.heads} />}
          </div>
        )
      }
    </ShowFrame>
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
