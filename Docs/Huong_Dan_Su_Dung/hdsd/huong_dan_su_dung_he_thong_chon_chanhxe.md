# Hướng Dẫn Sử Dụng Hệ Thống Chọn Chành Xe

## Mục Lục
1. [Giới Thiệu](#1-giới-thiệu)
2. [Truy Cập UI Quản Lý](#2-truy-cập-ui-quản-li)
3. [Quy Trình Tạo Đơn Hàng Mới](#3-quy-trình-tạo-dơn-hàng-mới)
4. [Quản Lý Chành Xe](#4-quản-li-chành-xe)
5. [Quản Lý Tuyến Xe](#5-quan-li-tuyến-xe)
6. [Quản Lý Lịch Chạy (Schedule)](#6-quan-li-lich-chay-schedule)
7. [Quản Lý Chuyến (Trip)](#7-quan-li-chuyen-trip)
8. [API Endpoints](#8-api-endpoints)
9. [Câu Hỏi Thường Gặp](#9-câu-hỏi-thường-gap)

---

## 1. Giới Thiệu

Hệ thống chọn chành xe mới được thiết kế để giúp nhân viên tạo đơn không cần nhớ các tuyến, giờ chạy và chành xe. Hệ thống sẽ tự động gợi ý chành phù hợp dựa trên:
- Lịch sử sử dụng của khách hàng
- Phường/xã nhận hàng
- Tuyến đường phù hợp
- Thời gian hiện tại

**Mô hình dữ liệu:**
```
Chành xe (Transporter) → Tuyến (Route) → Lịch chạy (Schedule) → Chuyến thực tế (Trip) → Đơn hàng (Order)
```

## 2. Truy Cập UI Quản Lý

### 2.1 Trang Danh Sách Chành Xe
- **URL:** `/transporters`
- **Truy cập:** Từ menu sidebar hoặc direct URL
- **Nội dung:** Danh sách chành xe, tìm kiếm, actions (xóa, chi tiết, tạo mới)

### 2.2 Tạo/Sửa Chành Xe
- Từ trang danh sách: bấm **Create** hoặc icon **Pen**
- Hoặc URL: `/transporters/:id` (chi tiết)
- **Fields:**
  - Tên chành xe (ví dụ: ABC, XYZ)
  - Mã chành xe
  - SĐT, Email, Người liên hệ
  - Tỉnh/thành, Phường/Xã
  - Trạng thái: ACTIVE / INACTIVE

### 2.3 Quản Lý Tuyến Xe
- **Truy cập:** `/transporters/:id/routes` (từ chi tiết chành xe)
- **Cho phép:** Tạo route mới, cấu hình xuất/arrival địa chỉ, cập nhật, xóa

### 2.4 Quản Lý Lịch Chạy (Schedule)
- **Truy cập:** `/transporters/:routeId/schedules`
- **Cho phép tạo lịch:**
  - Chọn ngày trong tuần (bitmask): T2(Mon), T3(Tue), T4(Wed), T5(Thu), T6(Fri), T7(Sat), CN(Sun)
  - Giờ nhận hàng: HH:MM (ví dụ: 08:00)
  - Giờ xuất bến: HH:MM (ví dụ: 09:00)
  - Dự kiến đến: HH:MM (ví dụ: 12:00)
  - Trạng thái: ACTIVE / INACTIVE

### 2.5 Quản Lý Chuyến (Trip)
- **Truy cập:** `/schedules/:scheduleId/trips?date=2026-08-13`
- **Cho phép:**
  - Tạo chuyến cho ngày cụ thể
  - Chọn trạng thái: PENDING/IN_PROGRESS/COMPLETED/CANCELLED
  - Nhập giờ thực tế khi chuyến chạy
  - Theo dõi orderCount

## 3. Quy Trình Tạo Đơn Hàng Mới

### Bước 1: Chọn Khách Hàng
- Truy cập `/orders/create` hoặc từ menu Orders → Create Order
- Chọn khách hàng hiện có hoặc tạo khách mới
- Hiển thị thông tin khách: tên, SĐT, dư nợ HMKD

### Bước 2: Chọn Người Mua
- Chọn từ danh sách khách hàng có sẵn
- Hoặc tạo khách hàng mới
- Hiển thị: tên, SĐT, dư nợ KH, nợ quá hạn

### Bước 3: Chọn Chành Xe ⭐ (NỘI DUNG MỚI)
Hệ thống sẽ tự động gợi ý chành phù hợp với priority:
1. **Đã từng gửi chành này** (khách hàng đã dùng chành trước)
2. **Đúng phường nhận** (chành có điểm nhận phù hợp phường khách)
3. **Đúng tuyến** (tuyến xe khớp với địa chỉ khách: HCM → Cần Thơ...)
4. **Chuyến gần nhất phù hợp thời gian** ⭐ (điểm mới - xem phần 4)
5. **Tần suất sử dụng trước đây**
6. **Lần sử dụng gần nhất**
7. **Đánh giá/chất lượng chành**

**Hiển thị trên UI:**
```
NGƯỜI MUA: Nguyễn Văn A
Phường: Ninh Kiều, Cần Thơ

CHÀNH XE ĐÃ TỪNG GỬI
────────────────────────

⭐ ABC
   Tuyến: HCM → Cần Thơ
   Chuyến gần nhất: 08:00 hôm nay (dự kiến đến 12:00)
   [ CHỌN ABC ]

⭐ XYZ
   Tuyến: HCM → Cần Thơ
   Chuyến: 14:00 ngày mai
   [ CHỌN XYZ ]

────────────────────────

[ 🔍 TÌM CHÀNH XE KHÁC ]
```

**Lựa chọn chauffeur:**
- **"Chuyến gần nhất"** - Chuyến có giờ xuất bến gần nhất với thời gian hiện tại
- **"Chuyến phù hợp thời gian giao"** - Chuyến mà khung giờ hoạt động bao gồm thời gian đơn đang tạo
- **"Tự chọn chuyến"** - Xem tất cả các chuyến khả dụng và chọn thủ công

### Bước 4: Chọn Sản Phẩm
- Chọn sản phẩm từ catalog
- Xem tổng tiền, phí vận chuyển

### Bước 5: Xác Nhận Đơn Hàng
- Xem thông tin đơn: khách, người mua, chành xe, sản phẩm
- Nhập kỳ hạn nợ, phương thức thanh toán
- Bấm "Xác nhận tạo đơn"

## 4. Quản Lý Chành Xe

### 4.1 Xem Danh Sách
- Trang `/transporters`
- Tìm kiếm theo tên, mã, SĐT, tỉnh/thành

### 4.2 Tạo Chành Xe Mới
- Bấm **Create** trên trang danh sách
- Hoặc bấm **Thêm chành xe mới** trong form
- Điền đầy đủ thông tin cơ bản

### 4.2 Quản Lý Tuyến Xe Của Chành
- Từ chi tiết chành xe: bấm menu **Tuyến xe**
- Hoặc URL: `/transporters/:id/routes`
- **Tạo route mới:**
  - Tên tuyến: ví dụ "HCM → Cần Thơ"
  - Xuất phát: Tỉnh/Thành, Phường/Xã
  - Đestination: Tỉnh/Thành, Phường/Xã
  - Ngày giao hàng (nếu có)

### 4.3 Quản Lý Lịch Chạy Của Tuyến
- Từ trang route: bấm menu **Lịch chạy**
- Hoặc URL: `/transporters/:routeId/schedules`
- **Tạo schedule mới:**
  - Chọn ngày trong tuần (bitmask): T2(Mon), T3(Tue), T4(Wed), T5(Thu), T6(Fri), T7(Sat), CN(Sun)
  - Giờ nhận hàng: HH:MM
  - Giờ xuất bến: HH:MM
  - Dự kiến đến: HH:MM
  - Trạng thái: ACTIVE (mặc định)

### 4.4 Quản Lý Chuyến Của Lịch
- Từ trang schedule: bấm menu **Chuyến**
- Hoặc URL: `/schedules/:scheduleId/trips?date=2026-08-13`
- **Tạo chuyến mới:**
  - Chọn ngày (ví dụ: 13/08/2026)
  - Trạng thái: PENDING (mặc định)
  - Giờ thực tế: nhập sau khi chuyến chạy
    - Giờ nhận hàng thực tế
    - Giờ xuất bến thực tế
    - Dự kiến đến thực tế

## 5. Ví Dụ Thực Tế

### Ví dụ 1: Tạo đơn lúc 15:30 thứ 2

**Dữ liệu hệ thống:**
- Chành ABC: Lịch chạy T2 (Thứ 2) lúc 08:00 và 14:00
- Chành XYZ: Lịch chạy T2 lúc 20:00

**Hệ thống hiển thị lúc 15:30 thứ 2:**
```
⭐ ABC
   Tuyến: HCM → Cần Thơ
   Chuyến gần nhất: 14:00 hôm qua (qua hạn, nên lên kế hoạch chuyến 08:00 mai)
   [ CHỌN ABC ]

⭐ XYZ
   Tuyến: HCM → Cần Thơ
   Chuyến: 20:00 hôm nay (chưa tới, còn 4,5 giờ)
   [ CHỌN XYZ ]
```

**Quyết định:** ABC ưu tiên vì đã từng dùng và có tuyến phù hợp, mặc dù XYZ cũng phù tuyến nhưng giờ chưa tới.

### Ví dụ 2: Tạo đơn lúc 09:00 thứ 3

**Dữ liệu hệ thống:**
- Chành ABC: Lịch chạy T3 (Thứ 3) lúc 08:00 và 14:00

**Hệ thống hiển thị lúc 09:00 thứ 3:**
```
⭐ ABC
   Tuyến: HCM → Cần Thơ
   Chuyến phù hợp thời gian: 08:00 hôm nay (chưa qua 30 phút, đang trong khung giờ)
   [ CHỌN ABC ]
```

**Quyết định:** ABC được chọn vì thời gian 08:00 hôm nay đang trong khoảng phù hợp (09:00 - 30 phút = vẫn hợp lệ).

## 6. Các Trường Hợp Đặc Biệt

### Trường hợp A: Không có lịch chạy hôm nay
- Hệ thống hiển thị: "Chưa có lịch chạy cho tuyến này"
- Cho chọn: "Chuyến sắp tới ngày mai" hoặc "Tự chọn chuyến"

### Trường hợp B: Giờ hiện tại vượt qua khung giờ schedule
- Hệ thống không chọn trip phù hợp thời gian
- Chuyển sang hiển thị chuyến sắp tới
- Nhân viên có thể chọn "Tự chọn chuyến"

### Trường hợp C: Khách hàng mới (chưa có lịch sử)
- Hệ thống bỏ qua priority 1 (chưa từng gửi chành)
- Tiếp tục theo priority 2-7 (tuyến, phường, thời gian...)

## 7. API Endpoints (Backend)

| Phương thức | Endpoint | Mô tả |
|------------|----------|-------|
| GET | `/api/transporters` | Lấy danh sách chành xe |
| GET | `/api/transporters/:id` | Chi tiết chành xe |
| POST | `/api/transporters` | Tạo chành xe mới |
| PUT | `/api/transporters/:id` | Cập nhật chành xe |
| DELETE | `/api/transporters/:id` | Xóa chành xe |
| GET | `/api/transporters/:id/routes` | Lấy tuyến xe của chành |
| POST | `/api/transporters/:id/routes` | Tạo tuyến mới |
| GET | `/api/transporters/routes/:routeId/schedules` | Lấy lịch chạy của tuyến |
| POST | `/api/transporters/routes/:routeId/schedules` | Tạo lịch chạy mới |
| GET | `/api/transporters/schedules/:scheduleId/trips?date=2026-08-13` | Lấy chuyến cho lịch và ngày |
| POST | `/api/transporters/schedules/:scheduleId/trips?date=2026-08-13` | Tạo chuyến mới |

## 9. Câu Hỏi Thường Gặp

### Q1: Tại sao hệ thống không tìm thấy chành phù hợp?
**A:** Có thể do:
- Chành xe không có schedule (lịch chạy) được cấu hình
- Ngày hôm nay không nằm trong daysOfWeek của schedule
- Chành xe đang có trạng thái INACTIVE
- Địa chỉ khách hàng không khớp với tuyến chành xe

### Q2: Tôi có thể tự định nghĩa bitmask daysOfWeek như thế nào?
**A:** Bitmask dùng hệ nhị phân:
- Bit 1 (value 1): Chủ Nhật (CN)
- Bit 2 (value 2): Thứ 2 (T2)
- Bit 3 (value 3): Thứ 2 + Thứ 3 (T2+T3 = 3)
- Bit 4 (value 4): Thứ 4 (T4)
- Bit 5 (value 8): Thứ 5 (T5)
- Bit 6 (value 16): Thứ 6 (T6)
- Bit 7 (value 32): Thứ 7 (T7)
- Bit
