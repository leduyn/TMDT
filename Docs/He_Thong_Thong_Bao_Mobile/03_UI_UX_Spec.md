# 03. ĐẶC TẢ GIAO DIỆN (UI/UX SPEC): HỆ THỐNG THÔNG BÁO MOBILE & WEB ADMIN

> **Phụ trách:** `Designer_Agent`  
> **Đồng bộ Design System:**  
> - Mobile: `mobile/src/theme/index.ts` (`Colors`, `Spacing`, `BorderRadius`, `FontSize`, `FontWeight`, `Shadow`) & `Ionicons`  
> - Web Admin: Next.js Tailwind / CSS variables (`var(--bg-card)`, `var(--border)`, `PageHeader`, `DataTable`, `Badge`) & `Lucide React`  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval — v1.1)

### 📝 Lịch sử cập nhật (Changelog)
| Phiên bản | Ngày | Phân loại | Nội dung thay đổi |
| :---: | :---: | :---: | :--- |
| `v1.0` | 2026-12-01 | Tính năng mới | Đặc tả `NotificationToast` và nâng cấp `NotificationsScreen` (4 nhóm lọc + Deep Link). |
| `v1.1` | 2026-12-01 | `[MAJOR CHANGE]` | Bổ sung tab lọc **Khuyến mãi (`PROMOTION`)**, wireframe **Màn Chi tiết Thông báo (`NotificationDetailScreen`)** trên Mobile hiển thị SP/DM/CTKM đính kèm, và wireframe **Trang Quản lý & Chủ động Push (`/admin/notifications`)** trên Web Admin kèm Live Preview. |

---

## 1. Luồng trải nghiệm người dùng (User Experience Flow)

1. **Khi App đang đóng / chạy nền:**
   - Hệ điều hành hiển thị Push Notification từ Expo (Tiêu đề + nội dung ngắn + âm thanh).
   - Người dùng chạm vào thông báo $\rightarrow$ App tự mở và điều hướng thẳng tới màn hình chi tiết tương ứng (`OrderDetail`, `Debt`, `AccountTypeSwitch`, hoặc `Notifications`).
2. **Khi App đang mở (Foreground):**
   - Ngay khi có thông báo mới (từ Push Listener hoặc Polling 30s), thanh **`NotificationToast`** trượt mượt từ mép trên màn hình xuống (SafeArea top) trong 4.5 giây.
   - Badge số đỏ trên biểu tượng chuông 🔔 ở `HomeScreen` tăng lên ngay lập tức.
   - Chạm vào `NotificationToast` $\rightarrow$ tự đánh dấu đã đọc + nhảy thẳng đến màn hình chi tiết.
3. **Trong màn hình Trung tâm Thông báo (`NotificationsScreen`):**
   - Người dùng có thể lọc nhanh theo 4 nhóm: **Tất cả** | **Đơn hàng** | **Công nợ** | **Tài khoản**.
   - Chạm **Đọc tất cả** để xóa sạch trạng thái chưa đọc.
   - Chạm vào 1 thông báo $\rightarrow$ tự động gọi `PUT /api/notifications/{id}/read` và chuyển sang màn hình đích (`OrderDetail`, `Debt`, `AccountTypeSwitch`, `Profile`).

---

## 2. Wireframe bố cục (ASCII / Markdown)

### 2.1. Thanh thông báo nổi In-App (`NotificationToast.tsx`)

```text
+---------------------------------------------------+
|  (SafeArea Top)                                   |
|  +---------------------------------------------+  |
|  | [🚚] Đơn hàng #DH20261201-005 đang giao  [✕]|  |  <-- Card nổi Shadow.lg, bo tròn 16
|  |      Đơn hàng đang trên đường vận chuyển... |  |      Viền trái màu theo category
|  +---------------------------------------------+  |
|                                                   |
|                (Nội dung màn hình)                |
+---------------------------------------------------+
```

### 2.2. Màn hình Trung tâm Thông báo (`NotificationsScreen.tsx`)

```text
+---------------------------------------------------+
|  ←  Thông báo                       (Header Navy) |
+---------------------------------------------------+
| [Tất cả] [Khuyến mãi] [Đơn hàng] [Công nợ] [TK]   | <-- 5 Filter Pills ngang (ScrollView)
+---------------------------------------------------+
|  ● 3 thông báo chưa đọc             [Đọc tất cả]  | <-- Chỉ hiện khi unreadCount > 0
+---------------------------------------------------+
|                                                   |
|  +---------------------------------------------+  |
|  | [🎁] Flash Sale tháng 12 - Giảm 15%      ●  |  |  <-- Có thumbnail nhỏ nếu đính ảnh
|  |     Ưu đãi đặc biệt nhóm sơn nội thất...    |  |
|  |     Vừa xong   [3 SP • 1 CTKM] Xem chi tiết›|  |
|  +---------------------------------------------+  |
|                                                   |
|  +---------------------------------------------+  |
|  | [⚠] Cảnh báo công nợ quá hạn #DH-002     ●  |  |  <-- Unread: nền primarySoft / errorLight
|  |     Khoản nợ 15.000.000đ đã quá hạn...      |  |      Viền trái 3px màu semantic
|  |     5 phút trước            Xem chi tiết ›  |  |
|  +---------------------------------------------+  |
|                                                   |
|  +---------------------------------------------+  |
|  | [🚚] Đơn hàng #DH-005 đang được giao     ●  |  |
|  |     Đơn hàng đang trên đường vận chuyển...  |  |
|  |     2 giờ trước             Xem chi tiết ›  |  |
|  +---------------------------------------------+  |
|                                                   |
|  +---------------------------------------------+  |
|  | [✅] Tài khoản đại lý đã được duyệt          |  |  <-- Đã đọc: nền trắng, opacity chữ dịu
|  |     Chúc mừng Đại lý Minh Anh! Tài khoản... |  |
|  |     01/12/2026 09:10                        |  |
|  +---------------------------------------------+  |
|                                                   |
|            [ Đang tải thêm... ]                   |  <-- Infinite scroll footer
+---------------------------------------------------+
```

### 2.3. Màn hình Chi tiết Thông báo giàu nội dung trên Mobile (`NotificationDetailScreen.tsx`) *(MỚI v1.1)*

```text
+---------------------------------------------------+
|  ←  Chi tiết thông báo              (Header Navy) |
+---------------------------------------------------+
|  +---------------------------------------------+  |
|  |            [ ẢNH BÌA CHIẾN DỊCH ]           |  |  <-- 16:9 Rounded banner (ẩn nếu ko có ảnh)
|  +---------------------------------------------+  |
|  [ 🎁 KHUYẾN MÃI ]               01/12/2026 13:00 |
|  Flash Sale tháng 12 — Giảm đến 15%               |
|  Nội dung mô tả chi tiết chương trình ưu đãi áp   |
|  dụng cho Đại lý đặt qua ứng dụng Mobile...       |
|                                                   |
|  -- CHƯƠNG TRÌNH KHUYẾN MÃI LIÊN KẾT ------------ |  <-- Hiện nếu có linkedPromotion
|  +---------------------------------------------+  |
|  | 🔥 Siêu sale cuối năm 2026                  |  |
|  | Giảm trực tiếp trên đơn từ 10 triệu         |  |
|  | HSD: 15/12/2026    [ Xem khuyến mãi  → ]    |  |  <-- Nhảy tới Promotions / AgencyRebate
|  +---------------------------------------------+  |
|                                                   |
|  -- DANH MỤC LIÊN QUAN -------------------------- |  <-- Hiện nếu có attachedCategories
|  [ 🎨 Sơn nội thất › ]  [ 🧱 Sơn chống thấm › ]   |  <-- Horizontal pills -> CategoryProducts
|                                                   |
|  -- SẢN PHẨM ĐÍNH KÈM (4) ----------------------- |  <-- Hiện nếu có attachedProducts
|  +---------------------+ +---------------------+  |
|  | [Ảnh SP 1]          | | [Ảnh SP 2]          |  |  <-- Tái sử dụng ProductCard hiện có!
|  | Sơn nội thất 18L    | | Sơn lót kháng kiềm  |  |      Hiển thị đúng giá đại lý áp dụng
|  | 1.062.500đ          | | 890.000đ            |  |
|  |   [ + Thêm giỏ ]    | |   [ + Thêm giỏ ]    |  |
|  +---------------------+ +---------------------+  |
+---------------------------------------------------+
```

### 2.4. Trang Quản lý & Chủ động Push Thông báo trên Web Admin (`/admin/notifications`) *(MỚI v1.1)*

```text
+===================================================================================+
| 🔔 Quản lý Thông báo & Push Mobile                   [ + Tạo chiến dịch Push mới ]|
+===================================================================================+
| [ Tổng chiến dịch ] [ Push đã gửi ] [ Tỷ lệ mở TB ] [ Thiết bị đã cài Push Token ]|
+===================================================================================+
| Tabs: [ 📣 Chiến dịch chủ động ]   [ 📋 Lịch sử thông báo hệ thống ]              |
+-----------------------------------------------------------------------------------+
| Tìm kiếm...        | Lọc trạng thái [Tất cả v] | Lọc danh mục [Tất cả v]          |
+--------------------+---------------------------+----------------------------------+
| Tiêu đề & Đính kèm | Đối tượng   | Trạng thái  | Kết quả Push / Đọc | Thao tác    |
+--------------------+-------------+-------------+--------------------+-------------+
| Flash Sale T12     | Khách sỉ    | [Đã gửi]    | 120 nhận / 115 push| Xem | Nhân  |
| 🎁 4 SP • 1 CTKM   | 01/12 13:00 |             | 👁 84 đã đọc (70%) | bản         |
+--------------------+-------------+-------------+--------------------+-------------+
| Bảo trì cuối tuần  | Toàn bộ     | [Hẹn giờ]   | 05/12/2026 20:00   | Sửa | Gửi   |
| ⚙ Hệ thống         |             |             |                    | ngay | Hủy  |
+===================================================================================+

--- MODAL / DRAWER TẠO & CHỈNH SỬA CHIẾN DỊCH (Layout 2 cột) ---
+--------------------------------------------------+-------------------------------+
| CỘT TRÁI: FORM CẤU HÌNH                          | CỘT PHẢI: LIVE MOBILE PREVIEW |
| 1. Nội dung thông báo                            |  +-------------------------+  |
|    - Tiêu đề * , Nội dung ngắn (Push) *          |  | [OS Push Preview]       |  |
|    - Phân loại [Khuyến mãi v], Ảnh bìa [Upload]  |  | 🔔 TMDT         bây giờ |  |
|    - Nội dung chi tiết (hiển thị khi bấm vào)    |  | Flash Sale T12          |  |
| 2. Đối tượng nhận                                |  | Ưu đãi đặc biệt...      |  |
|    (●) Toàn bộ ĐL  (○) Theo Sỉ/Lẻ  (○) Chọn ĐL   |  +-------------------------+  |
| 3. Đính kèm & Liên kết                           |                               |
|    - Đính kèm Sản phẩm: [Tìm & thêm nhiều SP...] |  +-------------------------+  |
|      [x Sơn 18L] [x Sơn lót]                     |  | [In-App Detail Preview] |  |
|    - Đính kèm Danh mục: [Chọn nhiều danh mục...] |  | [Ảnh bìa]               |  |
|    - Liên kết CTKM: [Chọn CTKM / Chiết khấu v]   |  | 🔥 CTKM liên kết        |  |
|    - Liên kết khác: [Màn hình / URL ngoài v]     |  | 📦 2 sản phẩm đính kèm  |  |
| 4. Thời điểm gửi                                 |  +-------------------------+  |
|    (●) Gửi ngay  (○) Hẹn giờ [dd/mm/yyyy HH:mm]  |                               |
|    (○) Lưu nháp                                  |  Dự kiến: ~128 đại lý nhận    |
|--------------------------------------------------|-------------------------------|
|             [ Hủy ]   [ Lưu nháp ]   [ 🚀 Gửi ngay / Lưu lịch hẹn ]              |
+==================================================================================+
```

---

## 3. Quy chuẩn màu sắc & Biểu tượng theo loại thông báo (Visual Coding)

| Nhóm / Mã sự kiện | Icon (`Ionicons`) | Màu Icon | Nền hộp Icon | Viền trái (khi chưa đọc) |
| :--- | :--- | :--- | :--- | :--- |
| `DEBT_OVERDUE`, `DEBT_INTEREST_CHARGED`, `DEBT_PAYMENT_REJECTED`, `GUARANTEE_REJECTED`, `ORDER_CANCELLED`, `ORDER_APPROVAL_REJECTED`, `AGENCY_REJECTED` | `alert-circle` / `close-circle` | `Colors.error` (`#E11D48`) | `Colors.errorLight` (`#FFF0F2`) | `Colors.error` |
| `DEBT_DUE_SOON`, `GUARANTEE_OFFSET_EXECUTED`, `AGENCY_PENDING_DEPOSIT` | `time-outline` / `warning-outline` | `Colors.warning` (`#F2994A`) | `Colors.warningLight` (`#FEF3C7`) | `Colors.warning` |
| `ORDER_DELIVERED`, `ORDER_PAYMENT_CONFIRMED`, `DEBT_PAYMENT_APPROVED`, `GUARANTEE_APPROVED`, `AGENCY_APPROVED`, `AGENCY_TYPE_SWITCH_APPROVED` | `checkmark-circle` | `Colors.success` (`#27AE60`) | `Colors.successLight` (`#EAF7EE`) | `Colors.success` |
| `ORDER_CREATED`, `ORDER_CONFIRMED`, `ORDER_PACKING`, `ORDER_DELIVERING` | `cube-outline` / `car-outline` | `Colors.info` (`#0284C7`) | `Colors.infoLight` (`#E0F2FE`) | `Colors.info` |
| `PROMOTION` / `CAMPAIGN_PUSH` (Khuyến mãi, SP đính kèm) | `gift-outline` / `megaphone-outline` | `Colors.accent` (`#F2994A`) | `Colors.warningLight` (`#FEF3C7`) | `Colors.accent` |
| `AGENCY_REGISTERED`, `SYSTEM`, mặc định | `notifications-outline` | `Colors.primary` (`#002045`) | `Colors.primarySoft` (`#F0F4FA`) | `Colors.primary` |

---

## 4. Đặc tả Trạng thái Giao diện (UI States)

| Trạng thái | Hành vi hiển thị |
| :--- | :--- |
| **Loading (lần đầu)** | Hiển thị `ActivityIndicator` màu `Colors.primary` căn giữa cùng dòng `"Đang tải thông báo..."`. |
| **Pull-to-Refresh** | Kéo xuống gọi `refreshNotifications()` tải lại trang đầu từ server. |
| **Load More (Phân trang)** | Khi cuộn tới cuối danh sách và `hasMore === true`, tự động gọi tải trang tiếp theo + hiện `ActivityIndicator` nhỏ ở footer. |
| **Empty State (Không có dữ liệu)** | Hiển thị vòng tròn mềm icon `notifications-off-outline` (size 48, `Colors.textTertiary`) + thông điệp theo tab đang chọn (VD: `"Chưa có thông báo công nợ nào"`). Tuyệt đối **không** hiển thị dữ liệu mẫu giả khi tài khoản đã kết nối server thật! |
| **Error State (Mất mạng / Server lỗi)** | Hiển thị hộp cảnh báo nhẹ + nút **"Thử lại"** (`Colors.primary`) để người dùng tải lại mà không bị trắng màn hình. |
| **Unread vs Read Item** | Chưa đọc: nền `#F8FAFC` / `Colors.primarySoft`, viền trái `3px`, tiêu đề `FontWeight.bold`, chấm xanh/đỏ ở góc phải. Đã đọc: nền `Colors.white`, viền `1px Colors.borderLight`, tiêu đề `FontWeight.medium`, ẩn chấm chưa đọc. |

---

## 5. Ràng buộc dữ liệu (Data Binding)

| Thành phần UI | Nguồn dữ liệu / State | Hành động (Event) |
| :--- | :--- | :--- |
| Badge trên `HomeScreen` 🔔 | `unreadCount` từ `useNotifications()` | `onPress` $\rightarrow$ `navigation.navigate('Notifications')` |
| Filter Tabs (`NotificationsScreen`) | Local state `activeCategory: 'ALL' \| 'PROMOTION' \| 'ORDER' \| 'DEBT' \| 'REGISTRATION'` | `onPress` $\rightarrow$ gọi `fetchByCategory(category)` |
| Thanh `"X thông báo chưa đọc"` | `unreadCount` | Nút `Đọc tất cả` $\rightarrow$ gọi `markAllAsRead(activeCategory)` |
| Item Card (`FlatList`) | `NotificationDTO` (`title`, `body`, `imageUrl`, `hasRichContent`, `eventCode`, `category`, `read`, `createdAt`, `referenceType`, `referenceId`, `deepLinkScreen`) | `onPress` $\rightarrow$ `markAsRead(item.id)` + nếu `hasRichContent` mở `NotificationDetail(id)` else `navigateFromNotification` |
| `NotificationDetailScreen` | `NotificationDetailDTO` từ `GET /api/notifications/{id}/detail` | Chạm SP $\rightarrow$ `ProductDetail`, Thêm giỏ $\rightarrow$ `useCart().addItem`, Chạm DM $\rightarrow$ `CategoryProducts`, Chạm CTA CTKM $\rightarrow$ `Promotions` / `AgencyRebate` |
| Web Admin `/admin/notifications` | `adminNotificationApi` (`campaigns`, `logs`, `stats`) + `productsApi` + `categoriesApi` + `promotionsApi` + `agenciesApi` | Tạo/Sửa/Gửi ngay/Hẹn giờ/Hủy lịch/Nhân bản chiến dịch & xem thống kê Open Rate |
| `NotificationToast` | `latestToastNotification` từ `NotificationContext` | `onPress` $\rightarrow$ đóng toast + `markAsRead` + `navigateFromNotification`; nút `✕` $\rightarrow$ đóng toast |

---

## 6. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

- **Liên kết Module khác:**
  - `NotificationsScreen.tsx`, `HomeScreen.tsx`, `NotificationToast.tsx` đều lấy dữ liệu từ `NotificationContext.tsx`.
  - `AppNavigator.tsx` truyền `navigationRef` cho `NotificationToast` và `NotificationContext` để hỗ trợ điều hướng Deep Link từ bất kỳ màn hình nào.
- **Liên kết API:**
  - Gọi `GET /api/notifications`, `GET /api/notifications/unread-count`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`, `POST/DELETE /api/notifications/device-tokens`.
- **Liên kết Database / Local Storage:**
  - Nguồn dữ liệu chính (Single Source of Truth) nằm ở bảng `notifications` trên PostgreSQL; `AsyncStorage` chỉ lưu tạm `expo_push_token` hiện tại để gửi yêu cầu hủy khi logout.
- **Dữ liệu đầu ra (Output Data / Events):**
  - Cập nhật tức thì badge thông báo trên UI, hiển thị In-App Toast, và điều hướng chính xác đến `OrderDetail`, `Debt`, `AccountTypeSwitch`, hoặc `Profile`.
