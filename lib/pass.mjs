// Thẻ qua cửa: cho phép tải mã trang báo cáo (trong đó có số liệu). Máy chủ cấp
// khi đăng nhập, gate.mjs kiểm tra ở cửa mà không cần hỏi cơ sở dữ liệu.
import { createHmac, timingSafeEqual } from "node:crypto";

export const PASS_COOKIE = "gp_pass";
export const PASS_DAYS = 7;

const mac = (secret, exp) => createHmac("sha256", secret).update(`pass\n${exp}`).digest("hex");

export function makePass(secret) {
  const exp = Date.now() + PASS_DAYS * 864e5;
  return `${exp}.${mac(secret, exp)}`;
}

export function checkPass(secret, cookieHeader) {
  if (!secret) return false;
  const raw = (cookieHeader || "").split(/;\s*/).find((c) => c.startsWith(`${PASS_COOKIE}=`));
  const [exp, sig] = (raw || "").slice(PASS_COOKIE.length + 1).split(".");
  if (!sig || !(Number(exp) > Date.now())) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(secret, exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
