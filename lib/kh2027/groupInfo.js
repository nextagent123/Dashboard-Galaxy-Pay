// Thông tin chi tiết theo nhóm, lấy từ file KH_Chien_luoc_2027_KB1_KB2.xlsx (bản 08/12/2026):
// sheet "Tổng hợp", "Vietjet", "Chi tiết HDFG", "Chi tiết KB2", "Chi phí".
// Số kế hoạch từng tháng của dự án nằm ở baseData.js; file này giữ cơ sở tính,
// nhóm con, KH 2026 để so sánh và các bảng giả định riêng của từng nhóm.
// Đơn vị: tỷ đồng (trừ khi ghi khác).

// Cơ sở tính theo dự án (cột "Cơ sở tính" sheet Tổng hợp).
export const BASIS = {
  "1.1": "Theo Phụ lục I",
  "1.2.1": "DT 0,8% GMV; LN 50% DT",
  "1.2.2": "Theo Phụ lục I",
  "1.2.3": "DT 120 triệu/tháng; LN 65% DT",
  "1.2.4": "DT 1% GMV; LN 100% DT",
  "1.2.5": "DT 0,8% GMV; LN 100% DT",
  "1.2.6": "DT 7,5 triệu/tháng; LN 100% DT",
  "1.3.1": "Theo Phụ lục I",
  "1.3.2": "Theo Phụ lục I",
  "1.3.3": "Theo Phụ lục I",
  "1.3.4": "Theo Phụ lục I",
  "1.4": "DT 2% GMV; LN 2% DT",
  "1.5": "DT 20 tỷ từ T07; không có LN",
  "1.6": "Giả định DT: Smartro, Alipay, Azupay từ T4; PayU từ T6; LN chờ bổ sung",
  "2.1": "DT 1,35% GMV; LN 10% DT",
  "2.2": "DT 1,35% GMV; LN 10% DT",
  "3.3": "Tài trợ 5 tỷ (T04), phí duy trì 5 tỷ; LN 20% DT",
  "3.4": "Theo P&L Ví Sky Travel; GĐ1 sandbox IFC: 50.000 ví, 250 điểm bán",
  "4.2": "GMV 300 tỷ, DT 6 tỷ; LN 20% DT",
};

// Nhóm con (chỉ nhóm Airline có): dòng cộng gộp hiển thị trước các dự án con.
export const SUBGROUPS = {
  1: [
    { code: "1.2", name: "Các dự án mở rộng" },
    { code: "1.3", name: "Topup đại lý B2B" },
  ],
};
export const subgroupOf = (p) => (SUBGROUPS[p.group] || []).find((s) => p.ma.startsWith(s.code + "."))?.code || null;

// Toàn công ty: thực đạt 2026 và KH 2026 (sheet Tổng hợp mục 1).
export const COMPANY_2026 = {
  actual: { GMV: 18000, DT: 235, LN: 65 },
  plan: { GMV: 24042.71, DT: 283.61, LN: 73.24 },
};

// KH 2026 theo nhóm (sheet Tổng hợp mục 2; GMV nhóm Airline từ sheet Vietjet).
export const GROUP_KH2026 = {
  1: { GMV: 23952.11, DT: 268.43, LN: 65.5 },
  2: { DT: 0, LN: 0 },
  3: { DT: 0, LN: 0 },
  4: { DT: 0, LN: 0 },
  5: { DT: 0, LN: 0 },
  6: { GMV: 90.6, DT: 15.18, LN: 7.74, note: "KH 2026 gồm ID Check (RAR) DT 10,99 tỷ – năm 2027 đã dừng" },
};

// Mô tả ngắn từng nhóm.
export const GROUP_INTRO = {
  1: "Các dịch vụ thanh toán Galaxy Pay cung cấp cho Vietjet: cổng thanh toán B2C (nguồn chính, ~82% doanh thu nhóm), các dự án mở rộng, topup đại lý qua ngân hàng, cổng CYBS_VCB, Internet tàu bay và Payment Hub quốc tế (KB2).",
  2: "Bán chéo giải pháp thanh toán cho khách hàng HDBank và Vikki Bank, cộng hạ tầng chấp nhận thanh toán kiều hối (KB2).",
  3: "Các nền tảng thanh toán số cấp quốc gia: Hub Giao thông, Hello Vietnam, Truy vết dòng tiền (Bộ Công an) và Sandbox VIFC – Ví Sky Travel (KB2).",
  4: "SkyPartner Platform: giai đoạn 1 trên app Vikki Bank, HDBank; Vikki Shop (KB2).",
  5: "Thầu và tổng thầu thiết bị thanh toán.",
  6: "Dịch vụ duy trì: OTA vé máy bay, thu hộ BHXH. ID Check (RAR) đã dừng triển khai.",
};

// Bảng cơ sở lập kế hoạch riêng từng nhóm. Mỗi bảng: { title, cap, head, rows, foot?, note? }.
export const GROUP_TABLES = {
  1: [
    {
      title: "Cơ sở tính Cổng CYBS_VCB (1.4)",
      cap: "Sheet Vietjet · mục 2",
      head: ["Chỉ tiêu", "Giá trị", "Ghi chú"],
      rows: [
        ["Số giao dịch", "125.000 giao dịch", ""],
        ["AOV", "4.800.000 đ", ""],
        ["GMV qua cổng", "600 tỷ", ""],
        ["Phí dịch vụ", "2%", "Tính phí CYBS bình quân 2%"],
        ["Doanh thu", "12 tỷ", "Từ T4, 1,33 tỷ/tháng"],
        ["Biên LN gộp", "2%", "Tỷ lệ thấp do chưa chốt giá cuối với VCB"],
        ["LN gộp", "0,24 tỷ", ""],
      ],
    },
    {
      title: "Payment Hub quốc tế (1.6 · chỉ KB2) theo đối tác",
      cap: "Sheet Chi tiết KB2 · LN gộp chờ bổ sung",
      head: ["Đối tác", "Bắt đầu", "DT/tháng", "DT 2027"],
      rows: [
        ["Smartro", "T4", "1,31 tỷ", "11,78 tỷ"],
        ["Azupay", "T4", "0,04 tỷ", "0,38 tỷ"],
        ["Alipay", "T4", "0,002 tỷ", "0,02 tỷ"],
        ["PayU", "T6", "0,10 tỷ", "0,70 tỷ"],
      ],
      foot: ["Cộng", "", "1,35–1,45 tỷ", "12,88 tỷ"],
    },
    {
      title: "Internet tàu bay (1.5)",
      cap: "Sheet Chi tiết KB2",
      head: ["Giai đoạn", "Doanh thu", "LN gộp"],
      rows: [
        ["T4–T6", "1,21 → 1,43 tỷ/tháng", "1,12 → 1,16 tỷ/tháng"],
        ["T7–T9", "2,20 → 4,39 tỷ/tháng", "1,30 → 1,69 tỷ/tháng"],
        ["T10–T12", "6,48 → 7,69 tỷ/tháng", "2,87 → 3,06 tỷ/tháng"],
        ["Cả năm", "35,03 tỷ", "16,82 tỷ (biên 48%)"],
      ],
      note: "Cột “Cơ sở tính” trong file ghi “DT 20 tỷ từ T07; không có LN” nhưng số từng tháng là 35,03 tỷ DT và 16,82 tỷ LN – cần xác nhận lại.",
    },
  ],
  2: [
    {
      title: "Giả định HDFG",
      cap: "Sheet Chi tiết HDFG · mục 1",
      head: ["Phương thức thanh toán", "Tỷ trọng GMV", "Phí dịch vụ"],
      rows: [
        ["QR", "30%", "0%"],
        ["Thẻ Napas & ví điện tử", "5%", "1%"],
        ["Thẻ quốc tế", "65%", "2%"],
      ],
      foot: ["Bình quân", "100%", "1,35%"],
      note: "AOV bình quân 1.000.000 đ/giao dịch · biên LN gộp 10% doanh thu.",
    },
    {
      title: "Chi tiết theo ngân hàng và phương thức",
      cap: "Sheet Chi tiết HDFG · mục 2 · tỷ đồng",
      head: ["Ngân hàng / phương thức", "Bắt đầu", "GMV", "Số giao dịch", "Doanh thu", "LN gộp"],
      rows: [
        ["2.1 Bán chéo – KH HDBank", "T4", "321,0", "321.000", "4,33", "0,43"],
        ["   QR", "", "96,3", "96.300", "0", "0"],
        ["   Thẻ Napas & ví", "", "16,05", "16.050", "0,16", "0,02"],
        ["   Thẻ quốc tế", "", "208,65", "208.650", "4,17", "0,42"],
        ["2.2 Bán chéo – KH Vikki Bank", "T1", "679,0", "679.000", "9,17", "0,92"],
        ["   QR", "", "203,7", "203.700", "0", "0"],
        ["   Thẻ Napas & ví", "", "33,95", "33.950", "0,34", "0,03"],
        ["   Thẻ quốc tế", "", "441,35", "441.350", "8,83", "0,88"],
      ],
      foot: ["Tổng HDFG (KB1)", "", "1.000", "1.000.000", "13,50", "1,35"],
    },
    {
      title: "Chi phí hoa hồng",
      cap: "Sheet Chi phí",
      head: ["Dự án", "Đối tác nhận", "Cơ sở", "Chi phí 2027"],
      rows: [["2.2 Bán chéo – KH Vikki Bank", "Vikki Bank", "5% doanh thu", "0,46 tỷ"]],
    },
  ],
  3: [
    {
      title: "Ghi chú dự án",
      cap: "Sheet Tổng hợp, Chi phí",
      head: ["Dự án", "Ghi chú"],
      rows: [
        ["3.1 Hub Giao thông", "GMV 100 tỷ, DT 1 tỷ, LN 20%; hoa hồng Gotrust 30% LN gộp = 0,06 tỷ/năm"],
        ["3.2 Truy vết dòng tiền (BCA)", "KB2 · DT 10 tỷ từ T7 (1,67 tỷ/tháng), LN 30%"],
        ["3.3 Hello Vietnam", "Tài trợ 5 tỷ (T4) + phí duy trì 5 tỷ; LN 20% DT"],
        ["3.4 Sandbox VIFC – Ví Sky Travel", "KB2 · theo P&L Ví Sky Travel; GĐ1 sandbox IFC: 50.000 ví, 250 điểm bán"],
      ],
    },
  ],
  4: [
    {
      title: "Ghi chú dự án",
      cap: "Sheet Chi tiết KB2",
      head: ["Dự án", "Ghi chú"],
      rows: [
        ["4.1 SkyPartner GĐ1", "Từ T4: GMV 34,7 tỷ/tháng; từ T7: 69,3 tỷ/tháng; DT 1% GMV, LN 20% DT"],
        ["4.2 Vikki Shop", "KB2 · từ T7: GMV 50 tỷ/tháng, DT 1 tỷ/tháng; LN 20% DT"],
      ],
    },
  ],
  5: [
    {
      title: "Tổng thầu thiết bị loa",
      cap: "Sheet Chi phí",
      head: ["Chỉ tiêu", "Giá trị"],
      rows: [
        ["Doanh thu", "3,00 tỷ (0,25 tỷ/tháng)"],
        ["LN gộp", "0,31 tỷ (biên 10,2%)"],
        ["Số thiết bị bán", "1.000 thiết bị"],
        ["Hoa hồng đối tác bán hàng", "105.000 đ/thiết bị = 0,105 tỷ"],
      ],
    },
  ],
  6: [
    {
      title: "So với KH 2026",
      cap: "Sheet Chi tiết KB2",
      head: ["Dự án", "KH 2026", "KH 2027"],
      rows: [
        ["6.1 ID Check (RAR)", "DT 10,99 tỷ · LN 7,32 tỷ", "Dừng triển khai"],
        ["6.2 OTA – vé máy bay", "GMV 61,2 tỷ", "GMV 61,2 tỷ · DT 0,18 tỷ"],
        ["6.3 BHXH – thu hộ", "DT 4,19 tỷ · LN 0,42 tỷ", "DT 4,19 tỷ · LN 0,36 tỷ"],
      ],
    },
  ],
};

// Chi phí bán hàng toàn khối 2027 (sheet Chi phí).
export const SALES_COST = [
  ["Hoa hồng Vikki Bank (5% DT bán chéo)", 0.458],
  ["Hoa hồng Gotrust (30% LN Hub Giao thông)", 0.06],
  ["Hoa hồng thiết bị loa (105.000 đ/thiết bị)", 0.105],
  ["Tiếp khách (10 triệu/tháng)", 0.12],
  ["Quà Trung thu (T8) và Tết (T12)", 0.3],
];
