// Chia nội dung một báo cáo đang hiển thị thành các trang trình chiếu.
// Báo cáo có thể đánh dấu data-show="Tên" để một khối thành phần riêng, data-show="off" để bỏ qua.
// Trang chiếu là bản sao của phần tử gốc nên số liệu và khung thông số khi rê chuột giống hệt báo cáo.

const GAP = 22;
const HEADING = ".sec__head h2, h2, h3, .sec__title";
const height = (el) => el.getBoundingClientRect().height;
const text = (el) => el?.textContent.replace(/\s+/g, " ").trim() || "";
const isCard = (el) => el.matches(".card, .sec, .k7-card, .kpi-card, .stat-card, .goal, .table-wrap, .k7-tablewrap, table, svg, details");
// Tên một khối: tiêu đề của nó, hoặc dòng chữ đầu tiên nếu dòng đó đúng là một tên.
function nameOf(el) {
  const heads = [...(el.matches(HEADING) ? [el] : el.querySelectorAll(HEADING))];
  if (heads.length > 2 && !el.matches(".sec")) return "";
  if (heads.length) {
    const own = [...heads[0].childNodes].find((x) => x.nodeType === 3 && x.textContent.trim());
    return text(own ? { textContent: own.textContent } : heads[0]);
  }
  const it = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (it.nextNode()) {
    const t = it.currentNode.textContent.trim();
    if (t.length > 1) return t.length >= 8 && t.length <= 60 && !/^[\d.,]|:$/.test(t) ? t : "";
  }
  return "";
}
const short = (t) => (t.length > 30 ? `${t.slice(0, 28).replace(/\s+\S*$/, "")}…` : t);

// Hàng chỉ có nút lọc, ô chọn thì không đưa lên trang chiếu.
function isToolbar(el, h) {
  return h <= 110 && !!el.querySelector("button, select, input") && !el.querySelector("table, h2, h3, .stat-card, .kpi-card") && !/\d[.,]?\d*\s*(tỷ|%|triệu)/.test(text(el));
}

function blocksOf(el, maxH, out = [], part = "") {
  for (const c of el.children) {
    if (c.matches(".topbar, .page-header, .k7-head, style, script, template, .fs-bg")) continue;
    if (c.dataset.show === "off") continue;
    const css = getComputedStyle(c);
    const h = height(c);
    if (h < 8 || css.display === "none" || css.position === "absolute" || css.position === "fixed") continue;
    if (isToolbar(c, h)) continue;
    const row = css.display === "grid" || (css.display === "flex" && css.flexDirection === "row");
    const own = c.dataset.show || part;
    // Dòng tên đứng đầu một phần phải đi cùng nội dung ngay sau nó, không chiếm riêng một trang.
    const top = out[out.length - 1];
    const lead = own && top?.part === own && top.h < 180 && out[out.length - 2]?.part !== own && top.h + GAP + h > maxH;
    if ((h > maxH * 1.12 || lead) && !isCard(c) && !row && c.children.length > 1) blocksOf(c, maxH, out, own);
    else out.push({ el: c, h, part: own });
  }
  return out;
}

export function collectSlides(main, size) {
  if (!main) return { slides: [], width: 1100 };
  const pad = getComputedStyle(main);
  const width = Math.round(main.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight));
  // Chiều cao vừa một trang khi chữ không nhỏ hơn trên báo cáo quá 15%.
  const maxH = Math.max(480, Math.min(size.h / 0.85, (width * size.h) / size.w * 1.3));
  const groups = [];
  let used = 0;
  for (const b of blocksOf(main, maxH)) {
    const cur = groups[groups.length - 1];
    const same = cur && cur[0].part === b.part && (b.part || cur[0].el.parentElement === b.el.parentElement);
    const note = cur && cur[0].part === b.part && b.h < 60 && !b.el.querySelector(HEADING);
    if (cur && ((same && used + GAP + b.h <= maxH) || note)) {
      cur.push(b);
      used += GAP + b.h;
    } else {
      groups.push([b]);
      used = b.h;
    }
  }
  const slides = groups
    .filter((g) => g.length > 1 || g[0].h >= 60)
    .map((g, n) => {
      // Chỉ có một mục: đưa tên mục lên đầu khung, bỏ ở dưới để khỏi lặp.
      const lone = g.length === 1 && g[0].el.matches(".sec") ? g[0].el.querySelector(":scope > .sec__head .sec__text h2") : null;
      const part = g[0].part;
      const first = part || (n ? g.map((b) => nameOf(b.el)).find(Boolean) : nameOf(g[0].el));
      return { els: g.map((b) => b.el), title: text(lone) || part, lone: !!lone, tab: short(first || "") || (n ? `Phần ${n + 1}` : "Tổng quan") };
    });
  // Một phần chiếm nhiều trang thì đánh số: "Topup QR 1", "Topup QR 2".
  const many = (t) => slides.filter((s) => s.tab === t).length > 1;
  const tabs = slides.map((s, n) => (many(s.tab) ? `${s.tab} ${slides.slice(0, n + 1).filter((x) => x.tab === s.tab).length}` : s.tab));
  slides.forEach((s, n) => (s.tab = tabs[n]));
  const h1 = document.querySelector("#topbar-title h1") || main.querySelector("h1");
  return { slides, width, title: text(h1), sub: text(main.querySelector(".page-sub, .k7-head p")) };
}

// Chép một khối, ghi nhớ phần tử gốc của từng phần tử bản sao và ngược lại.
function copy(el, toSrc, toCopy) {
  const c = el.cloneNode(true);
  const pair = (from, to) => {
    toSrc.set(to, from);
    toCopy.set(from, to);
    if (to.matches("select, input, textarea")) to.value = from.value;
    if (to.matches("a, button, select, input, textarea, summary, [tabindex]")) to.tabIndex = -1;
    // Giữ mã của màu chuyển sắc trong biểu đồ, bỏ các mã còn lại để không trùng với trang gốc.
    if (to.id && !to.closest("svg")) to.removeAttribute("id");
    for (let i = 0; i < from.children.length; i++) pair(from.children[i], to.children[i]);
  };
  pair(el, c);
  return c;
}

// Vẽ một trang chiếu vào root. Trả về hàm dọn dẹp.
export function drawSlide(root, slide) {
  const main = document.querySelector(".app-shell > .main-content");
  const toSrc = new WeakMap();
  const toCopy = new WeakMap();
  const made = new Map();
  // Dựng lại các lớp bọc ngoài (rỗng) để giữ đúng kiểu dáng của báo cáo.
  const parentCopy = (el) => {
    if (!el || el === main) return root;
    if (made.has(el)) return made.get(el);
    const c = el.cloneNode(false);
    c.style.height = "auto";
    c.style.minHeight = "0";
    parentCopy(el.parentElement).append(c);
    made.set(el, c);
    return c;
  };
  root.replaceChildren();
  root.classList.toggle("lone", slide.lone);
  const els = slide.els.filter((el) => el.isConnected);
  els.forEach((el) => parentCopy(el.parentElement).append(copy(el, toSrc, toCopy)));

  // Rê chuột trên trang chiếu: chuyển sang biểu đồ gốc để hiện đúng khung thông số của nó.
  let over = null;
  const send = (type, el, related, at = {}) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: related, ...at }));
  const leave = () => {
    if (over?.isConnected) send("mouseout", over, null);
    over = null;
  };
  const move = (e) => {
    if (e.buttons || !(e.target instanceof Element)) return;
    const src = toSrc.get(e.target);
    if (!src?.isConnected) return leave();
    const a = e.target.getBoundingClientRect();
    const b = src.getBoundingClientRect();
    const at = { clientX: b.left + ((e.clientX - a.left) / (a.width || 1)) * b.width, clientY: b.top + ((e.clientY - a.top) / (a.height || 1)) * b.height };
    if (src !== over) {
      if (over?.isConnected) send("mouseout", over, src, at);
      else send("mouseover", src, null, at);
      over = src;
    }
    send("mousemove", src, null, at);
  };
  root.addEventListener("mousemove", move);
  root.addEventListener("mouseleave", leave);

  // Báo cáo gốc thay đổi (khung thông số, số liệu tự làm mới) thì chép lại đúng phần vừa đổi.
  const seen = new MutationObserver((list) => {
    for (const el of els) {
      let top = null;
      for (const r of list) {
        const t = r.target.nodeType === 1 ? r.target : r.target.parentElement;
        if (!t || !el.contains(t)) continue;
        if (!top) top = t;
        while (!top.contains(t)) top = top.parentElement;
      }
      const old = top && toCopy.get(top);
      if (old?.isConnected) old.replaceWith(copy(top, toSrc, toCopy));
    }
  });
  els.forEach((el) => seen.observe(el, { subtree: true, childList: true, attributes: true, characterData: true }));

  return () => {
    leave();
    seen.disconnect();
    root.removeEventListener("mousemove", move);
    root.removeEventListener("mouseleave", leave);
    root.replaceChildren();
  };
}
