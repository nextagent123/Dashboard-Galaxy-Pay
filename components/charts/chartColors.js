// Chữ dùng sắc đậm để dễ đọc; mảng màu lớn trong biểu đồ dùng sắc sáng của logo cho nhẹ mắt.
const FILL = {
  "var(--green)": "var(--chart-green)",
  "var(--amber)": "var(--chart-amber)",
  "var(--red)": "var(--chart-red)",
  "var(--cyan)": "var(--chart-sky)",
};

export const fillOf = (color) => FILL[color] || color;
export const softOf = (color) => (color === "var(--accent)" ? "var(--data-soft)" : `color-mix(in srgb, ${fillOf(color)} 48%, var(--card-bg))`);
// Một dãy số: chỉ điểm cao nhất mang màu đậm.
export const peakIndex = (values) => values.indexOf(Math.max(...values));
