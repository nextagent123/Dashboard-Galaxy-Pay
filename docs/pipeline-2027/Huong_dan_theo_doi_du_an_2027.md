# Hướng dẫn theo dõi kinh doanh các dự án 2027 – Galaxy Pay

Tài liệu này dùng cho hai việc:

1. Thống nhất cách Khối Kinh doanh, các phòng ban và Ban lãnh đạo theo dõi các dự án trong Kế hoạch 2027.
2. Làm đặc tả để dựng module **"Theo dõi dự án 2027"** trên dashboard salereport.vn (Claude Code).

Đi kèm tài liệu này, trong cùng thư mục:

| File | Nội dung |
|---|---|
| `KH_Chien_luoc_2027_KB1_KB2.xlsx` | File kế hoạch gốc (bản cuối 08/12/2026) – nguồn dữ liệu kế hoạch |
| `danh_muc_du_an.json` | 27 dự án: mã, tên, nhóm, mức độ, tháng bắt đầu có doanh thu, kế hoạch cả năm, dòng tương ứng trong sheet "Chi tiết KB2" |
| `kh_2027_theo_thang.csv` | Kế hoạch GMV, doanh thu, LN gộp của từng dự án theo 12 tháng (đơn vị: tỷ đồng) – dùng để nạp dữ liệu ban đầu |

---

## 0. Logic chính: pipeline go-live

Mỗi dự án là một **nguồn đóng góp** GMV, doanh thu, LN gộp. Dự án mang lại số khi go-live đúng hạn. Vì vậy theo dõi theo 2 nhóm:

| Nhóm | Số dự án | DT 2027 | Theo dõi gì |
|---|---|---|---|
| Đang vận hành | 15 | 263,5 tỷ | Kết quả hằng tháng so kế hoạch (mục 4) |
| Pipeline KB1 (dự án mới) | 6 | 57,4 tỷ (LN 18,7) | Mốc go-live: mục tiêu KD vs cam kết Tech Hub |
| Pipeline KB2 (dự án mới, tiềm năng) | 5 | 43,2 tỷ (LN 7,3) | Như trên |

(6.1 RAR đã dừng, không tính.)

### 0.1 Ai giữ việc gì

Kinh doanh **không điều phối dự án**. Mỗi bên chỉ giữ phần của mình:

| Trường | Người cập nhật |
|---|---|
| Đóng góp GMV / doanh thu / LN gộp 2027 | Kinh doanh (lấy từ file kế hoạch) |
| **Mục tiêu go-live** (ngày KD cần để đạt kế hoạch) | Kinh doanh |
| **Cam kết go-live của Tech Hub** | Tech Hub |
| Giai đoạn hiện tại | Tech Hub |
| Go-live thực tế | Tech Hub xác nhận, KD đồng ý |
| Ghi chú vướng mắc | Bên đang giữ việc |

### 0.2 Các giai đoạn pipeline

`Chờ Tech Hub cam kết` → `Phát triển & tích hợp` → `UAT` → `Go-live` → `Có doanh thu`

- Dự án mới tạo ở giai đoạn `Chờ Tech Hub cam kết` cho đến khi Tech Hub nhập ngày cam kết.
- Chuyển sang `Có doanh thu` khi tháng đầu tiên có doanh thu thực hiện > 0; từ đó dự án được theo dõi như nhóm đang vận hành.

### 0.3 Tự động tính

- **Lệch mốc (tháng)** = tháng cam kết Tech Hub − tháng mục tiêu KD (âm hoặc 0 là ổn).
- **Doanh thu bị ảnh hưởng** = tổng KH doanh thu của các tháng từ tháng mục tiêu đến trước tháng cam kết Tech Hub (sau go-live: đến trước tháng go-live thực tế). Tính tương tự cho GMV, LN gộp.
- **Cờ cảnh báo:**
  - Chưa có cam kết Tech Hub khi còn ≤ 60 ngày đến mục tiêu.
  - Cam kết Tech Hub muộn hơn mục tiêu KD.
  - Đã qua ngày cam kết mà chưa go-live.

### 0.4 Danh sách pipeline 2027 theo 6 nhóm

Mục tiêu KD = tháng đầu tiên có doanh thu trong file kế hoạch. "DT mất nếu trễ 1 tháng" = doanh thu kế hoạch bình quân mỗi tháng (tỷ đồng). Dashboard nhóm dự án theo đúng 6 nhóm của kế hoạch, mỗi nhóm có dòng tổng và dòng "đang vận hành".

| Nhóm / Mã | Dự án | KB | DT 2027 | LN gộp | GMV | Mục tiêu KD | Cam kết Tech Hub | DT mất nếu trễ 1 tháng |
|---|---|---|---|---|---|---|---|---|
| **1. Airline – dịch vụ cho Vietjet** | *Pipeline 5 dự án · đang vận hành 9 dự án, DT 235,96* | | **60,72** | **17,26** | | | | **6,74** |
| 1.5 | Internet tàu bay | KB1 | 35,03 | 16,82 | – | T4/2027 | (Tech Hub nhập) | 3,89 |
| 1.6 | Payment Hub quốc tế | KB2 | 12,88 | (chờ) | (chờ) | T4/2027 | (Tech Hub nhập) | 1,43 |
| 1.4 | Cổng CYBS_VCB | KB1 | 12,00 | 0,24 | – | T4/2027 | (Tech Hub nhập) | 1,33 |
| 1.3.4 | Topup đại lý – BIDV | KB1 | 0,62 | 0,16 | 1.560 | T4/2027 | (Tech Hub nhập) | 0,07 |
| 1.3.3 | Topup đại lý – MB Bank | KB1 | 0,19 | 0,04 | 5.280 | T4/2027 | (Tech Hub nhập) | 0,02 |
| **2. Giải pháp thanh toán số HDFG** | *Pipeline 2 dự án · đang vận hành: Bán chéo KH Vikki, DT 9,17* | | **5,83** | **1,93** | | | | **0,61** |
| 2.1 | Bán chéo – KH HDBank | KB1 | 4,33 | 0,43 | 321 | T4/2027 | (Tech Hub nhập) | 0,48 |
| 2.3 | Kiều hối | KB2 | 1,50 | 1,50 | 859 | T1/2027 | (Tech Hub nhập) | 0,13 |
| **3. Hạ tầng thanh toán số quốc gia** | *Pipeline 2 dự án · đang vận hành: Hub Giao thông, Hello Vietnam, DT 11,00* | | **22,77** | **4,64** | | | | **2,73** |
| 3.4 | Sandbox VIFC – Ví Sky Travel | KB2 | 12,77 | 1,64 | 257,4 | T1/2027 | (Tech Hub nhập) | 1,06 |
| 3.2 | Truy vết dòng tiền (BCA) | KB2 | 10,00 | 3,00 | – | T7/2027 | (Tech Hub nhập) | 1,67 |
| **4. SkyPartner Platform** | *Pipeline 2 dự án · toàn bộ nhóm là dự án mới* | | **11,20** | **2,24** | | | | **1,58** |
| 4.1 | SkyPartner giai đoạn 1 | KB1 | 5,20 | 1,04 | 520 | T4/2027 | (Tech Hub nhập) | 0,58 |
| 4.2 | Vikki Shop | KB2 | 6,00 | 1,20 | 300 | T7/2027 | (Tech Hub nhập) | 1,00 |
| **5. Thầu & tổng thầu** | *Không có dự án mới · đang vận hành: Thiết bị thanh toán, DT 3,00* | | – | – | | | | – |
| **6. Dịch vụ duy trì** | *Không có dự án mới · đang vận hành: OTA, BHXH, DT 4,37 · RAR đã dừng* | | – | – | | | | – |
| **Tổng pipeline** | *11 dự án* | | **100,52** | **26,07** | | | | **11,66** |

Đối chiếu: đang vận hành 263,5 + pipeline 100,52 = KB2 364,02 tỷ.

Lưu ý: Sandbox VIFC và Kiều hối đang để mục tiêu T1/2027 trong kế hoạch (doanh thu chia đều 12 tháng). Nếu thực tế go-live muộn hơn, Kinh doanh điều chỉnh lại mục tiêu và kế hoạch theo tháng.

### 0.5 Chia sẻ

- Màn hình **Pipeline go-live** (mục 5.0) là trang chung cho Kinh doanh, Tech Hub và Ban lãnh đạo.
- Họp pipeline 2 tuần/lần, 20 phút, chỉ xem các dự án có cờ cảnh báo.

---

## 1. Nguyên tắc theo dõi

1. **Một nguồn số duy nhất.** Kế hoạch lấy từ file Excel KB1/KB2. Số thực hiện nhập vào dashboard. Không theo dõi qua email hay nhóm chat riêng.
2. **Mỗi dự án có một PIC** (người phụ trách kinh doanh). Chỉ PIC được nhập số và ghi nguyên nhân, hành động cho dự án của mình.
3. **Đo theo 3 tầng chỉ số:**
   - **Kết quả:** GMV, doanh thu, LN gộp so với kế hoạch.
   - **Vận hành:** chỉ số giải thích vì sao đạt hoặc không đạt (số khách/merchant hoạt động, số giao dịch, giá trị bình quân, tỷ lệ phí…).
   - **Báo trước:** chỉ số cho biết tháng sau có đạt không (merchant mới, ví mở mới, đối tác đang tích hợp…).
4. **Phân rã doanh thu** để biết lệch ở đâu: Doanh thu = GMV × tỷ lệ phí; GMV = số khách hoạt động × số giao dịch/khách × giá trị bình quân/giao dịch.
5. **Chốt số ngày 5 hằng tháng.** Sau ngày 5, số tháng trước bị khóa, chỉ Admin hoặc Kế toán mở lại được.

---

## 2. Dữ liệu kế hoạch

### 2.1 Kịch bản

- **KB1** = các dự án có mức độ `DTK` (đang triển khai). Tổng 2027: GMV **33.808,6** tỷ · Doanh thu **320,87** tỷ · LN gộp **78,45** tỷ.
- **KB2** = KB1 + các dự án mức độ `TN` (tiềm năng). Tổng 2027: GMV **35.225** tỷ · Doanh thu **364,02** tỷ · LN gộp **85,79** tỷ.

Dashboard luôn hiển thị cả hai: KB1 là cam kết, KB2 là mục tiêu mở rộng.

### 2.2 Nguồn trong file Excel

- Danh sách dự án: sheet `Kịch bản`, dòng 18–44 (cột A mã, B tên, C mức độ).
- Số theo tháng: sheet `Chi tiết KB2`, cột D–O = T1–T12, đơn vị **đồng** (chia 10^9 để ra tỷ). Mỗi dự án có 3 dòng GMV / Doanh thu / LN gộp. Số dòng của từng dự án nằm trong `danh_muc_du_an.json` (trường `dong_excel_KB2`).
- Khi kế hoạch thay đổi, nạp lại file và lưu thành **phiên bản kế hoạch mới** (giữ phiên bản cũ để đối chiếu).

### 2.3 Danh mục 27 dự án

| Mã | Dự án | Nhóm | Mức độ | Bắt đầu có DT | DT KH 2027 (tỷ) |
|---|---|---|---|---|---|
| 1.1 | Cổng thanh toán B2C | Airline | DTK | T1 | 232,50 |
| 1.2.1 | Cổng VJ B2B | Airline | DTK | T1 | 0,10 |
| 1.2.2 | MBNT B2C | Airline | DTK | T1 | 0 (theo GMV) |
| 1.2.3 | iACV check-in online | Airline | DTK | T1 | 1,44 |
| 1.2.4 | VJ SkyPOS | Airline | DTK | T1 | 1,44 |
| 1.2.5 | Kiosk VJ | Airline | DTK | T1 | 0,10 |
| 1.2.6 | QR Top-up | Airline | DTK | T1 | 0,09 |
| 1.3.1 | Topup đại lý – HDBank | Airline | DTK | T1 | 0 (theo GMV) |
| 1.3.2 | Topup đại lý – Vietcombank | Airline | DTK | T1 | 0,30 |
| 1.3.3 | Topup đại lý – MB Bank | Airline | DTK | T4 | 0,19 |
| 1.3.4 | Topup đại lý – BIDV | Airline | DTK | T4 | 0,62 |
| 1.4 | Cổng CYBS_VCB | Airline | DTK | T4 | 12,00 |
| 1.5 | Internet tàu bay | Airline | DTK | T4 | 35,03 |
| 1.6 | Payment Hub quốc tế | Airline | TN | T4 | 12,88 |
| 2.1 | Bán chéo giải pháp thanh toán – KH HDBank | HDFG | DTK | T4 | 4,33 |
| 2.2 | Bán chéo giải pháp thanh toán – KH Vikki Bank | HDFG | DTK | T1 | 9,17 |
| 2.3 | Hạ tầng chấp nhận thanh toán kiều hối | HDFG | TN | T1 | 1,50 |
| 3.1 | Hub Giao thông | Hạ tầng QG | DTK | T1 | 1,00 |
| 3.2 | Truy vết dòng tiền (Bộ Công an) | Hạ tầng QG | TN | T7 | 10,00 |
| 3.3 | Nền tảng Hello Vietnam | Hạ tầng QG | DTK | T1 | 10,00 |
| 3.4 | Sandbox VIFC – Ví Sky Travel | Hạ tầng QG | TN | T1 | 12,77 |
| 4.1 | SkyPartner giai đoạn 1 (app Vikki, HDBank) | SkyPartner | DTK | T4 | 5,20 |
| 4.2 | Vikki Shop | SkyPartner | TN | T7 | 6,00 |
| 5.1 | Thiết bị thanh toán | Thầu | DTK | T1 | 3,00 |
| 6.1 | ID Check (RAR) – dừng triển khai | Duy trì | DTK | – | 0 |
| 6.2 | OTA – vé máy bay | Duy trì | DTK | T1 | 0,18 |
| 6.3 | BHXH – thu hộ | Duy trì | DTK | T1 | 4,19 |

Ghi chú:
- **6.1 RAR** đã dừng: giữ trong danh mục để đủ lịch sử, đánh dấu `Dừng`, không tính trạng thái.
- **1.6 Payment Hub quốc tế:** kế hoạch mới có doanh thu, GMV và LN gộp đang để 0, chờ bổ sung.
- **Trạm Công dân số** chưa có trong file Excel (doanh thu gộp 700 triệu/trạm, phân bổ 100 / 250 / 350 tỷ cho 2027–2029). Khi có kế hoạch theo tháng thì thêm như một dự án `TN` riêng, loại doanh thu **gộp**, không cộng vào doanh thu thuần.

---

## 3. Chỉ số theo dõi từng dự án

| Mã | Chỉ số vận hành (tầng 2) | Chỉ số báo trước (tầng 3) |
|---|---|---|
| 1.1 Cổng B2C | Số giao dịch, giá trị bình quân, tỷ lệ giao dịch thành công, tỷ lệ phí | Lượng khách Vietjet, tỷ trọng thẻ quốc tế |
| 1.2.x Dịch vụ mở rộng VJ | Số giao dịch / số thiết bị hoặc quầy hoạt động | Điểm bán, quầy mới triển khai |
| 1.3.x Topup đại lý | GMV theo ngân hàng, số đại lý hoạt động | Đại lý mới kết nối |
| 1.4 CYBS_VCB | Số giao dịch, giá trị bình quân, phí bình quân | Tỷ trọng luồng quốc tế chuyển qua CYBS |
| 1.5 Internet tàu bay | Số tàu đã lắp, số khách mua gói/chuyến, doanh thu/khách | Lịch lắp tàu |
| 1.6 Payment Hub quốc tế | Doanh thu theo đối tác (Smartro, Alipay, Azupay, PayU) | Thị trường, đối tác sắp mở |
| 2.1–2.2 Bán chéo HDBank, Vikki | Số merchant có giao dịch, GMV/merchant | Merchant do ĐVKD giới thiệu, merchant mới onboard |
| 2.3 Kiều hối | Số giao dịch, giá trị nhận | Kênh chi trả mới |
| 3.1 Hub Giao thông | Số giao dịch qua VNeID | Địa phương/tuyến mới kết nối |
| 3.2 Truy vết dòng tiền | Số yêu cầu xử lý | Mốc nghiệm thu |
| 3.3 Hello Vietnam | Người dùng hoạt động, giao dịch | Merchant, dịch vụ mới tích hợp |
| 3.4 Sky Travel | Ví hoạt động, GMV/ví, điểm bán có giao dịch | Ví mở mới (KH 2027: 50.000 ví, 250 điểm bán) |
| 4.1 SkyPartner | Số đối tác đang chạy, GMV, doanh thu/đối tác | Đối tác đang tích hợp |
| 4.2 Vikki Shop | Đơn hàng, giá trị đơn bình quân | Sản phẩm/nhà cung cấp mới |
| 5.1 Thiết bị | Số thiết bị giao | Gói thầu đang chào |
| 6.2 OTA | Số vé, giá trị bình quân | – |
| 6.3 BHXH | Số giao dịch thu hộ | – |

Mỗi chỉ số có: tên, đơn vị, mục tiêu năm (nếu có), số thực hiện theo tháng. PIC tự đề xuất mục tiêu tháng 1/2027, Khối Kinh doanh duyệt.

---

## 4. Cách tính

Gọi `m` là tháng đang xem (1–12), `KH(t)`, `TH(t)` là kế hoạch, thực hiện tháng `t` của một chỉ tiêu.

| Chỉ số | Công thức |
|---|---|
| % hoàn thành tháng | `TH(m) / KH(m)` (KH = 0 → để trống) |
| KH lũy kế | `Σ KH(1..m)` |
| TH lũy kế | `Σ TH(1..m)` |
| % hoàn thành lũy kế | `TH lũy kế / KH lũy kế` |
| Dự báo cả năm | `TH lũy kế + Σ KH(m+1..12) × (% hoàn thành lũy kế)` – giữ tỷ lệ đang đạt cho các tháng còn lại |
| % dự báo so KH năm | `Dự báo cả năm / KH cả năm` |
| Chênh lệch | `TH lũy kế − KH lũy kế` |
| Biên LN gộp | `LN gộp / Doanh thu` – tính cho từng dự án, từng nhóm, pipeline, đang vận hành và toàn kế hoạch; so KH vs TH |

**Ngưỡng biên LN gộp:** ≥ 20% tốt (xanh) · 10–20% trung bình (cam) · < 10% thấp (đỏ). Dự án chưa có số LN (như Payment Hub quốc tế) hiện "Chờ số".
Biên kế hoạch 2027: toàn KB2 23,6% (KB1 24,4%); pipeline 25,9%; đang vận hành 22,7%. Theo nhóm (KB2): Airline 24,7% · Hạ tầng QG 20,3% · SkyPartner 20,0% · HDFG 19,0% · Thầu 10,3% · Duy trì 9,4%.
| Doanh thu ảnh hưởng do go-live trễ | `Σ KH doanh thu của các tháng từ tháng go-live kế hoạch đến tháng trước go-live thực tế` |

**Chỉ tiêu dùng để xếp trạng thái:** doanh thu; nếu KH doanh thu lũy kế = 0 thì dùng GMV (ví dụ 1.2.2 MBNT, 1.3.1 Topup HDBank).

**Trạng thái dự án:**

| Trạng thái | Điều kiện |
|---|---|
| Chưa đến kỳ | KH lũy kế = 0 (chưa đến tháng bắt đầu có doanh thu) |
| Chưa nhập | Đã đến kỳ nhưng chưa có số TH tháng `m` |
| Xanh | % hoàn thành lũy kế ≥ 95% |
| Vàng | 80% ≤ % hoàn thành lũy kế < 95% |
| Đỏ | % hoàn thành lũy kế < 80%, hoặc go-live trễ ≥ 1 tháng so với kế hoạch |
| Dừng | Dự án đã dừng (6.1 RAR) |

Dự án **Đỏ** bắt buộc có: nguyên nhân (chọn tầng chỉ số gây lệch), hành động, người xử lý, hạn xử lý.

**Cộng dồn:** theo nhóm (1–6), theo KB1 (chỉ `DTK`) và KB2 (tất cả), dùng cùng công thức trên số đã cộng.

---

## 5. Màn hình cần dựng trên salereport.vn

### 5.0 Pipeline go-live (trang chính, chia sẻ chung)
- 4 thẻ số: Doanh thu kế hoạch (kèm biên LN), Đang vận hành, Pipeline, DT mất nếu cả pipeline trễ 1 tháng; nút chuyển KB1/KB2.
- 2 biểu đồ tròn: cơ cấu doanh thu kế hoạch theo 6 nhóm; cơ cấu doanh thu pipeline theo nhóm.
- Khối "Biên lợi nhuận gộp theo nhóm": thanh ngang theo ngưỡng màu, vạch biên bình quân; cột "Biên LN" trong bảng từng dự án.
- Bảng kanban theo 5 giai đoạn (mục 0.2); mỗi thẻ dự án hiện: mã, tên, DT 2027, mục tiêu KD, cam kết Tech Hub, cờ cảnh báo.
- Dạng bảng: các cột như mục 0.4, kèm "Lệch mốc" và "Doanh thu bị ảnh hưởng"; sắp xếp mặc định theo DT 2027 giảm dần.
- Tổng "Doanh thu bị ảnh hưởng" của toàn pipeline đặt ở đầu trang.
- Quyền sửa: Kinh doanh sửa đóng góp và mục tiêu; Tech Hub sửa cam kết, giai đoạn, go-live thực tế. Mỗi lần đổi ngày cam kết lưu lịch sử (ngày cũ, ngày mới, lý do).

### 5.1 Tổng quan (Ban lãnh đạo)
- Bộ chọn tháng và kịch bản (KB1 / KB2).
- 3 thẻ số: GMV, Doanh thu, LN gộp – TH lũy kế, % so KH lũy kế, dự báo cả năm.
- Biểu đồ đường KH vs TH theo tháng (doanh thu), cộng dồn.
- Bảng theo 6 nhóm: KH, TH, % lũy kế, dự báo.
- Đếm số dự án theo trạng thái (Xanh / Vàng / Đỏ / Chưa nhập).
- Danh sách 3 dự án lệch âm lớn nhất (theo chênh lệch doanh thu lũy kế), kèm nguyên nhân và hành động.
- Danh sách dự án KB2 đã có doanh thu thật.

### 5.2 Danh sách dự án
- Bảng 27 dự án: mã, tên, nhóm, mức độ, PIC, go-live KH / thực tế, DT KH tháng, DT TH tháng, % tháng, % lũy kế, dự báo, trạng thái.
- Lọc theo nhóm, mức độ, trạng thái, PIC.

### 5.3 Chi tiết dự án
- Biểu đồ KH vs TH 12 tháng cho GMV, doanh thu, LN gộp.
- Phân rã doanh thu: số khách/merchant hoạt động, số giao dịch, giá trị bình quân, tỷ lệ phí – so tháng trước.
- Chỉ số báo trước theo tháng.
- Nhật ký nguyên nhân / hành động / người xử lý / hạn / tình trạng.

### 5.4 Nhập số liệu
- PIC nhập TH tháng: GMV, doanh thu, LN gộp, các chỉ số vận hành và báo trước.
- Kế toán xác nhận doanh thu, LN gộp chính thức (có thể ghi đè số PIC tạm nhập).
- Khóa số sau ngày 5 của tháng kế tiếp; lưu lịch sử chỉnh sửa (ai, khi nào, giá trị cũ/mới).
- Nhập hàng loạt bằng file Excel/CSV theo mẫu (cùng cột với `kh_2027_theo_thang.csv`).

### 5.5 Báo cáo 1 trang
- Xuất PDF báo cáo tháng cho Ban lãnh đạo theo nội dung màn hình Tổng quan.

---

## 6. Phân quyền

| Vai trò | Quyền |
|---|---|
| PIC dự án | Xem tất cả; nhập TH và nguyên nhân/hành động cho dự án được giao |
| Tech Hub (đầu mối từng dự án) | Nhập cam kết go-live, giai đoạn, go-live thực tế, vướng mắc kỹ thuật cho dự án trong pipeline |
| Trưởng phòng / Khối Kinh doanh | Xem tất cả; duyệt mục tiêu chỉ số; giao PIC |
| Kế toán | Xác nhận, chốt doanh thu và LN gộp; mở khóa số |
| Ban lãnh đạo | Xem tổng quan, báo cáo |
| Admin | Nạp kế hoạch phiên bản mới, quản lý người dùng |

---

## 7. Quy trình hằng tháng

| Thời điểm | Việc | Người làm |
|---|---|---|
| Ngày 1–3 | Nhập số TH tháng trước và chỉ số vận hành | PIC |
| Ngày 4 | Đối chiếu doanh thu, LN gộp với sổ sách | Kế toán |
| Ngày 5 | Chốt số, khóa tháng | Kế toán |
| Tuần đầu tháng | Họp Khối Kinh doanh 30 phút: chỉ bàn dự án Vàng, Đỏ | Khối Kinh doanh, PIC |
| Hai tuần/lần | Báo cáo 1 trang cho Ban lãnh đạo | Khối Kinh doanh |
| Hằng quý | Rà dự án cần hỗ trợ từ Vietjet, HDBank, Vikki, HD SAISON; quyết định mở rộng / điều chỉnh / dừng | Ban lãnh đạo |

Dự án **mới go-live**: theo dõi hằng tuần trong 3 tháng đầu (giai đoạn dễ chững nhất), sau đó theo tháng.

---

## 8. Kiểm tra sau khi dựng (nghiệm thu)

1. Nạp `kh_2027_theo_thang.csv`: tổng cả năm phải khớp file Excel:
   - KB1: GMV 33.808,6 · DT 320,87 · LN 78,45 (tỷ đồng)
   - KB2: GMV 35.225 · DT 364,02 · LN 85,79 (tỷ đồng)
2. Nhóm Airline KB2: GMV 31.098 · DT 296,68 · LN 73,14.
3. Doanh thu KB2 theo tháng của 1.6 Payment Hub quốc tế: T1–T3 = 0; T4–T5 ≈ 1,35; T6–T12 ≈ 1,45 tỷ.
4. Nhập thử TH = 90% KH cho mọi dự án tháng 3 → trạng thái các dự án đã đến kỳ là **Vàng**; dự án bắt đầu từ T4/T7 là **Chưa đến kỳ**; 6.1 là **Dừng**.
5. Dự báo cả năm khi TH = 100% KH mọi tháng phải bằng đúng KH cả năm.
6. Pipeline: 11 dự án; tổng DT 2027 = 100,52 tỷ (KB1 57,37 + KB2 43,15). Nhập thử cam kết Tech Hub của 1.5 Internet tàu bay là T6/2027 → lệch 2 tháng, doanh thu bị ảnh hưởng = KH doanh thu T4 + T5 của dự án này.
