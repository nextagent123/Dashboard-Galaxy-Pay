# Gói bàn giao: Module "Pipeline go-live dự án 2027" cho salereport.vn

Gói này dùng để dựng module theo dõi pipeline go-live và kết quả kinh doanh các dự án Kế hoạch 2027 của Galaxy Pay trên salereport.vn bằng Claude Code.

## Cách dùng

1. Giải nén gói vào thư mục code salereport.vn, ví dụ `docs/pipeline-2027/`.
2. Mở Claude Code tại thư mục gốc của dự án salereport.vn.
3. Gõ yêu cầu:

> Đọc toàn bộ thư mục `docs/pipeline-2027/`. Dựng module "Pipeline go-live 2027" theo `Huong_dan_theo_doi_du_an_2027.md`, giao diện theo `giao_dien/Main.dc.html` và ảnh `giao_dien/man_hinh_mau.png`, nạp dữ liệu từ `du_lieu/`. Trước khi code, xem cấu trúc dự án hiện có (framework, Prisma schema, phân quyền) và đề xuất kế hoạch triển khai.

## Nội dung gói

| File | Vai trò |
|---|---|
| `Huong_dan_theo_doi_du_an_2027.md` | Đặc tả: logic pipeline go-live, ai giữ việc gì (Kinh doanh / Tech Hub), công thức tính (% hoàn thành, dự báo, DT mất nếu trễ, biên LN gộp), trạng thái, màn hình, phân quyền, quy trình, nghiệm thu |
| `du_lieu/danh_muc_du_an.json` | 27 dự án: mã, tên, nhóm, mức độ (DTK = KB1, TN = chỉ KB2), tháng bắt đầu có doanh thu, KH cả năm GMV/DT/LN |
| `du_lieu/kh_2027_theo_thang.csv` | Kế hoạch GMV, doanh thu, LN gộp theo 12 tháng của từng dự án (tỷ đồng) |
| `du_lieu/KH_Chien_luoc_2027_KB1_KB2.xlsx` | File kế hoạch gốc (bản 08/12/2026) để đối chiếu |
| `giao_dien/Main.dc.html` | Mẫu giao diện trang Pipeline go-live (thiết kế trên Claude Design). Phần markup là bố cục, màu, chữ; phần `<script type="text/x-dc">` (`renderVals`) chứa toàn bộ logic tính: lọc KB1/KB2, tổng theo nhóm, biểu đồ tròn, biên LN, ngưỡng màu. Chỉ dùng làm tham chiếu, viết lại bằng framework của salereport.vn |
| `giao_dien/man_hinh_mau.png` | Ảnh chụp giao diện mẫu |

## Những điểm cần giữ đúng

- **6 nhóm dự án** theo kế hoạch: 1 Airline – Vietjet, 2 HDFG, 3 Hạ tầng thanh toán số quốc gia, 4 SkyPartner Platform, 5 Thầu & tổng thầu, 6 Dịch vụ duy trì.
- **KB1** = dự án `DTK`; **KB2** = tất cả. Tổng 2027: KB1 DT 320,87 · LN 78,45 · GMV 33.808,6; KB2 DT 364,02 · LN 85,79 · GMV 35.225 (tỷ đồng).
- **Pipeline** = 11 dự án mới (DT 100,52 tỷ); **đang vận hành** = 15 dự án (DT 263,5 tỷ); 6.1 RAR đã dừng.
- **Kinh doanh** chỉ nhập đóng góp và mục tiêu go-live; **Tech Hub** nhập ngày cam kết go-live, giai đoạn, go-live thực tế.
- **DT mất nếu trễ** = tổng KH doanh thu của các tháng bị lùi (theo kế hoạch từng tháng); bản mẫu đang hiển thị bình quân/tháng.
- **Biên LN gộp** = LN gộp / doanh thu; ngưỡng ≥ 20% xanh, 10–20% cam, < 10% đỏ.
- Màu chủ đạo Galaxy Pay: tím `#6B45F5`, nền `#F6F5FB`, chữ `#1F1A33`; font Be Vietnam Pro.

## Số liệu cần bổ sung trước khi chạy thật

- Payment Hub quốc tế (1.6): GMV và LN gộp đang để 0.
- Kiều hối (2.3): LN đang bằng doanh thu (biên 100%) – cần kiểm tra lại.
- Cổng CYBS_VCB (1.4): biên 2% – xác nhận lại.
- Trạm Công dân số: chưa có trong file kế hoạch (doanh thu gộp 700 triệu/trạm; 100 / 250 / 350 tỷ cho 2027–2029).
- Ngày cam kết go-live của Tech Hub cho 11 dự án pipeline.
