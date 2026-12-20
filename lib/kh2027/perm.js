// Phân quyền module Kế hoạch 2027 (đặc tả mục 0.1 và 6). Dùng ở cả giao diện
// (ẩn/hiện ô nhập) và API route (kiểm tra thật trước khi ghi).

export function rolesOf(state, user) {
  if (!user) return [];
  return state?.roles?.users?.[user.u] || [];
}

export function has(state, user, role) {
  return rolesOf(state, user).includes(role);
}

export function assignOf(state, ma) {
  return state?.roles?.assign?.[ma] || {};
}

// action:
//  golive.target  – mục tiêu go-live (Kinh doanh)
//  golive.tech    – cam kết, giai đoạn, go-live thực tế, vướng mắc (Tech Hub)
//  golive.agree   – Kinh doanh đồng ý go-live thực tế
//  actual.pic     – nhập số thực hiện, chỉ số, nguyên nhân/hành động (PIC)
//  actual.kt      – xác nhận doanh thu/LN gộp chính thức (Kế toán)
//  lock           – khóa / mở khóa tháng (Kế toán)
//  metric.target  – duyệt mục tiêu chỉ số (Trưởng phòng/Khối KD)
//  assign         – giao PIC / đầu mối Tech Hub (Trưởng phòng/Khối KD)
//  admin          – nạp kế hoạch, gán vai trò (Admin)
export function can(state, user, action, ma) {
  if (!user) return false;
  if (user.isAdmin) return true;
  const r = rolesOf(state, user);
  const a = ma ? assignOf(state, ma) : {};
  const isPic = !!ma && a.pic === user.u;
  switch (action) {
    case "golive.target":
    case "golive.agree":
    case "actual.pic":
      return r.includes("kd_lead") || (r.includes("kd") && isPic);
    case "golive.tech":
      return r.includes("techhub") && (!a.techhub || a.techhub === user.u);
    case "actual.kt":
    case "lock":
      return r.includes("ketoan");
    case "metric.target":
    case "assign":
      return r.includes("kd_lead");
    default:
      return false;
  }
}

export function canAny(state, user, action, projects) {
  return projects.some((p) => can(state, user, action, p.ma));
}
