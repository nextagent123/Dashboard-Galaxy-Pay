import Icon from "./Icon";

const P = {
  coin: ["M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z", "M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7", "M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5"],
  flow: ["M4 8h14l-4-4", "M20 16H6l4 4"],
  gain: ["M3 17l6-6 4 4 8-9", "M15 6h6v6"],
  users: ["M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z", "M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6", "M16 4.5a3.5 3.5 0 0 1 0 6.3", "M18 14.4c2.1.9 3.5 2.9 3.5 5.6"],
  device: ["M7 3h10a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 17 21H7a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 7 3Z", "M10 17.5h4"],
  gift: ["M4 11h16v9H4z", "M3 7h18v4H3z", "M12 7v13", "M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3.5 2"],
  alert: ["M12 4 2.5 20h19L12 4Z", "M12 10v4.5", "M12 17.3v.1"],
  target: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
};
// Thứ tự quan trọng: nhãn khớp dòng nào trước thì lấy hình đó.
const RULES = [
  [/mất|trễ|lệch/i, "alert"],
  [/chờ|thực hiện|dự báo/i, "clock"],
  [/hoa hồng/i, "gift"],
  [/gmv/i, "flow"],
  [/LN|lợi nhuận/i, "gain"],
  [/doanh thu|TB/i, "coin"],
  [/thiết bị/i, "device"],
  [/khách|KH|CTV/i, "users"],
];

export default function StatIcon({ label = "", children }) {
  const hit = RULES.find(([re]) => re.test(String(label)));
  return (
    <span className="stat-ico" aria-hidden="true">
      {children || <Icon paths={P[hit ? hit[1] : "target"]} size={22} />}
    </span>
  );
}
