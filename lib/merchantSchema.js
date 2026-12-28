export const MERCHANT_STATUSES = [
  { key: "moi_tao", label: "Mới tạo", color: "#94a3b8", step: 0 },
  { key: "da_khai_bao", label: "Đã khai báo", color: "#60a5fa", step: 1 },
  { key: "can_bo_sung", label: "Cần bổ sung", color: "#fbbf24", step: 2 },
  { key: "cho_duyet", label: "Chờ duyệt", color: "#c084fc", step: 3 },
  { key: "da_duyet", label: "Đã duyệt", color: "#34d399", step: 4 },
  { key: "tu_choi", label: "Từ chối", color: "#fb7185", step: -1 },
  { key: "da_sinh_hd", label: "Đã sinh HĐ", color: "#2dd4bf", step: 5 },
  { key: "da_ky", label: "Đã ký", color: "#a78bfa", step: 6 },
  { key: "hoat_dong", label: "Hoạt động", color: "#22c55e", step: 7 },
];

export const MERCHANT_ROLES = {
  merchant: "Merchant",
  sales: "Sales",
  sales_lead: "Sales Lead",
  risk: "Risk/Compliance",
  legal: "Legal",
  ops: "Operations",
  admin: "System Admin",
};

export function getStatusInfo(key) {
  return MERCHANT_STATUSES.find((s) => s.key === key) || MERCHANT_STATUSES[0];
}

export function canTransition(fromStatus, toStatus, role) {
  const transitions = {
    moi_tao: { da_khai_bao: ["merchant", "sales", "admin"] },
    da_khai_bao: {
      cho_duyet: ["sales", "sales_lead", "admin"],
      can_bo_sung: ["sales", "sales_lead", "risk", "admin"],
    },
    can_bo_sung: {
      da_khai_bao: ["merchant", "sales", "admin"],
    },
    cho_duyet: {
      da_duyet: ["risk", "sales_lead", "admin"],
      tu_choi: ["risk", "sales_lead", "admin"],
      can_bo_sung: ["risk", "sales_lead", "admin"],
    },
    da_duyet: {
      da_sinh_hd: ["legal", "ops", "admin"],
    },
    da_sinh_hd: {
      da_ky: ["legal", "ops", "admin"],
    },
    da_ky: {
      hoat_dong: ["ops", "admin"],
    },
    tu_choi: {
      moi_tao: ["sales", "admin"],
    },
  };
  const allowed = transitions[fromStatus]?.[toStatus];
  if (!allowed) return false;
  return allowed.includes(role) || allowed.includes("admin");
}
