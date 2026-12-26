// Đường cong mềm đi đúng qua mọi điểm và không vọt quá giá trị thật (monotone cubic).
export default function smoothPath(points) {
  const p = points.map(([x, y]) => [Number(x), Number(y)]);
  const n = p.length;
  if (n === 0) return "";
  if (n < 3) return "M" + p.map((q) => q.join(",")).join("L");
  const d = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1));
  const m = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  let out = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1][0] - p[i][0]) / 3;
    out += `C${p[i][0] + h},${p[i][1] + m[i] * h} ${p[i + 1][0] - h},${p[i + 1][1] - m[i + 1] * h} ${p[i + 1][0]},${p[i + 1][1]}`;
  }
  return out;
}

export const fromPoints = (str) => smoothPath(str.trim().split(/\s+/).map((q) => q.split(",")));
