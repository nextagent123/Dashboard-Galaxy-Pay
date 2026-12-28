// Phần đăng nhập dùng được ở trình duyệt. Danh sách tài khoản và việc kiểm tra
// mật khẩu nằm ở máy chủ: lib/users.js, lib/userStore.js, lib/session.js.

// Bản cũ lưu mã mật khẩu trong trình duyệt; dọn đi khi mở trang.
export function clearOldSession() {
  try {
    ["gpDashUser", "gpDashExtraUsers", "gpDashUserOverrides"].forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore (private browsing / storage disabled)
  }
}

export function initialsFromName(name) {
  const parts = name.split(/\s+/);
  const first = (parts[0] || "")[0] || "";
  const last = (parts[parts.length - 1] || "")[0] || "";
  return (first + last).toUpperCase() || "U";
}
