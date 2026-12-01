# 01. ĐẶC TẢ THIẾT KẾ TÍNH NĂNG: HỆ THỐNG GỬI & QUẢN LÝ THÔNG BÁO (NOTIFICATION) ĐẾN APP MOBILE

> **Phụ trách:** `PM_Agent`  
> **Thư mục tính năng:** `Docs/He_Thong_Thong_Bao_Mobile/`  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval — v1.1)  
> **Phạm vi tác động:** Backend (Spring Boot + PostgreSQL), Web Admin (Next.js `/admin/notifications`) & Mobile App (Expo React Native)

### 📝 Lịch sử cập nhật (Changelog)
| Phiên bản | Ngày | Phân loại | Nội dung thay đổi |
| :---: | :---: | :---: | :--- |
| `v1.0` | 2026-12-01 | Tính năng mới | Thiết kế hệ thống thông báo tự động 3 luồng: Đăng ký, Đơn hàng, Công nợ (In-App + Expo Push). |
| `v1.1` | 2026-12-01 | `[MAJOR CHANGE]` | Bổ sung **Trang Quản lý & Chủ động Push Thông báo (Web Admin `/admin/notifications`)** cho phép chọn tập khách hàng, hẹn giờ/gửi ngay, đính kèm **danh sách sản phẩm**, **danh sách danh mục**, **liên kết chương trình khuyến mãi**, ảnh bìa, theo dõi tỷ lệ đã đọc và **Màn chi tiết thông báo (`NotificationDetailScreen`)** trên Mobile. |

---

## 1. Kết quả kiểm tra hiện trạng hệ thống (Audit Findings)

Sau khi rà soát toàn bộ codebase Backend và Mobile, hiện trạng tính năng thông báo như sau:

| Thành phần | Hiện trạng | Khoảng trống cần xây dựng |
| :--- | :--- | :--- |
| **Backend (`modules/`)** | **Chưa có module `notification`.** Không có bảng `notifications`, không có `NotificationController` cho `/api/notifications`, không có cơ chế lưu Push Token thiết bị và chưa gắn trigger gửi thông báo ở `AgencyService`, `OrderService`, `CreditService`, `DebtTransactionService`, `GuaranteeDepositService`, hay các `Scheduler`. | Cần xây dựng mới hoàn chỉnh module `notification` (Entity, Repository, Service, Controller, Expo Push Client, Event Listener bất đồng bộ, Due-Soon Scheduler). |
| **Mobile Context (`NotificationContext.tsx`)** | Đang gọi `GET /api/notifications` và `PUT /api/notifications/{id}/read`, nhưng vì Backend chưa có API nên tự rơi vào `catch` và hiển thị **2 thông báo mẫu hardcode (`DEFAULT_SAMPLE_NOTIFICATIONS`)**. Ngoài ra chỉ gọi 1 lần khi mở app (ngay cả khi chưa đăng nhập), không tự refresh sau khi login. | Kết nối API thật theo trạng thái `isAuthenticated`, hỗ trợ phân trang, đếm chưa đọc thật, tự động làm mới khi quay lại app (`AppState`) & đăng ký **Expo Push Notification** (`expo-notifications`). |
| **Mobile UI (`NotificationsScreen.tsx`)** | Giao diện cơ bản, chỉ có danh sách phẳng, chưa phân nhóm (Đơn hàng / Công nợ / Tài khoản), chưa bấm để điều hướng sang màn hình chi tiết (Deep Link), chưa có In-App Toast Banner khi có thông báo mới. | Nâng cấp `NotificationsScreen` theo Design System hiện tại: filter tabs theo danh mục, icon màu theo loại sự kiện, bấm để nhảy thẳng tới `OrderDetail`, `Debt`, `AccountTypeSwitch`, và hiển thị Toast Banner khi đang mở app. |

---

## 2. Mục tiêu & Phạm vi nghiệp vụ (Objectives & Scope)

Xây dựng hệ thống thông báo 2 lớp đồng bộ cho khách hàng/đại lý trên ứng dụng Mobile:
1. **Thông báo trong ứng dụng (In-App Notification Center):** Lưu trữ lịch sử vĩnh viễn trong PostgreSQL, đồng bộ badge số chưa đọc trên icon chuông ở `HomeScreen`, lọc theo nhóm, đánh dấu đã đọc từng mục hoặc đọc tất cả, và chạm để điều hướng sâu (Deep Link).
2. **Thông báo đẩy ngoài ứng dụng (Mobile Push Notification qua Expo Push Service):** Khi app đóng/chạy nền hoặc đang mở, thiết bị Android/iOS nhận được thông báo đẩy ngay trên thanh trạng thái hệ điều hành (OS Notification Tray), kèm âm thanh & rung; chạm vào thông báo ngoài màn hình khóa sẽ mở thẳng màn hình chi tiết liên quan.

---

## 3. Danh mục sự kiện gửi thông báo (Notification Event Matrix)

### 3.1. Luồng Đăng ký & Tài khoản đại lý (`category = REGISTRATION`)

| Mã sự kiện (`eventCode`) | Thời điểm kích hoạt | Người nhận | Tiêu đề & Nội dung mẫu | Màn hình đích (Deep Link) |
| :--- | :--- | :--- | :--- | :--- |
| `AGENCY_REGISTERED` | Sau khi đại lý hoàn tất đăng ký (`/api/auth/agency/signup` / `AgencyService.register`) | Chủ đại lý vừa đăng ký | **Đăng ký đại lý thành công**<br>Hồ sơ đại lý `{agencyName}` đã được tiếp nhận và đang chờ quản trị viên phê duyệt. | `Profile` |
| `AGENCY_APPROVED` | Admin duyệt đại lý (`AgencyService.approveAgency` $\rightarrow$ `ACTIVE`) | Chủ đại lý | **Tài khoản đại lý đã được duyệt**<br>Chúc mừng `{agencyName}`! Tài khoản của bạn đã kích hoạt thành công. Bạn có thể bắt đầu đặt hàng ngay. | `Home` |
| `AGENCY_PENDING_DEPOSIT` | Admin chuyển trạng thái sang chờ nộp tiền bảo lãnh (`PENDING_DEPOSIT`) | Chủ đại lý | **Yêu cầu hoàn tất tiền bảo lãnh**<br>Hồ sơ đại lý đã qua bước thẩm định. Vui lòng hoàn tất tiền bảo lãnh để kích hoạt đầy đủ quyền đặt hàng sỉ. | `Debt` |
| `AGENCY_REJECTED` | Admin từ chối hồ sơ đăng ký (`REJECTED`) | Chủ đại lý | **Hồ sơ đăng ký chưa được duyệt**<br>Hồ sơ đại lý `{agencyName}` chưa được phê duyệt. Lý do: `{reason}`. | `Profile` |
| `AGENCY_TYPE_SWITCH_APPROVED` | Admin duyệt chuyển đổi `RETAIL ↔ WHOLESALE` (`AgencyService.approveUpgrade`) | Chủ đại lý | **Chuyển đổi loại hình tài khoản thành công**<br>Tài khoản của bạn đã được chuyển sang `{Khách sỉ / Khách lẻ}`. | `AccountTypeSwitch` |
| `AGENCY_TYPE_SWITCH_REJECTED` | Admin từ chối chuyển đổi loại hình (`AgencyService.approveUpgrade` reject) | Chủ đại lý | **Yêu cầu chuyển đổi loại hình bị từ chối**<br>Yêu cầu chuyển sang `{targetType}` chưa được duyệt. Lý do: `{note}`. | `AccountTypeSwitch` |

### 3.2. Luồng Đơn hàng (`category = ORDER`)

| Mã sự kiện (`eventCode`) | Thời điểm kích hoạt | Người nhận | Tiêu đề & Nội dung mẫu | Màn hình đích (Deep Link) |
| :--- | :--- | :--- | :--- | :--- |
| `ORDER_CREATED` | Khi tạo đơn thành công (`OrderService.createOrder*`) | Chủ đại lý (+ Nhân viên tạo đơn nếu có) | **Đặt hàng thành công #{orderCode}**<br>Đơn hàng trị giá `{totalAmount}` đã được ghi nhận với trạng thái `{statusLabel}`. | `OrderDetail(orderId)` |
| `ORDER_CONFIRMED` | Admin duyệt / xác nhận đơn (`approveOrder` / `confirmAppPendingOrder` / `updateOrderStatus` $\rightarrow$ `CONFIRMED`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Đơn hàng #{orderCode} đã được xác nhận**<br>Đơn hàng của bạn đã được xác nhận và chuẩn bị chuyển sang bộ phận kho. | `OrderDetail(orderId)` |
| `ORDER_APPROVAL_REJECTED` | Admin từ chối duyệt đơn (`rejectApproval`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Đơn hàng #{orderCode} cần điều chỉnh**<br>Đơn hàng chưa được phê duyệt. Lý do: `{reason}`. | `OrderDetail(orderId)` |
| `ORDER_PACKING` | Kho bắt đầu soạn hàng (`updateOrderStatus` $\rightarrow$ `PACKING`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Đang soạn hàng đơn #{orderCode}**<br>Kho hàng đang đóng gói sản phẩm cho đơn hàng của bạn. | `OrderDetail(orderId)` |
| `ORDER_DELIVERING` | Bắt đầu giao hàng (`updateOrderStatus` $\rightarrow$ `DELIVERING` / `SHIPPING`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Đơn hàng #{orderCode} đang được giao**<br>Đơn hàng đang trên đường vận chuyển đến địa chỉ nhận hàng của bạn. | `OrderDetail(orderId)` |
| `ORDER_DELIVERED` | Giao hàng thành công (`updateOrderStatus` $\rightarrow$ `DELIVERED` / `COMPLETED`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Giao hàng thành công đơn #{orderCode}**<br>Đơn hàng `{totalAmount}` đã được giao thành công. Cảm ơn bạn đã đồng hành! | `OrderDetail(orderId)` |
| `ORDER_CANCELLED` | Đơn hàng bị hủy bởi Admin hoặc tự động hủy do quá hạn (`cancelOrder`, `OrderTimeoutScheduler`) | Chủ đại lý (+ Nhân viên tạo đơn) | **Đơn hàng #{orderCode} đã bị hủy**<br>Đơn hàng đã bị hủy. Lý do: `{reason}`. | `OrderDetail(orderId)` |
| `ORDER_PAYMENT_CONFIRMED` | Kế toán xác nhận đã nhận tiền đơn hàng (`OrderService.confirmPayment`) | Chủ đại lý | **Xác nhận thanh toán đơn #{orderCode}**<br>Hệ thống đã xác nhận thanh toán thành công cho đơn hàng #{orderCode}. | `OrderDetail(orderId)` |

### 3.3. Luồng Công nợ & Tiền bảo lãnh (`category = DEBT`)

| Mã sự kiện (`eventCode`) | Thời điểm kích hoạt | Người nhận | Tiêu đề & Nội dung mẫu | Màn hình đích (Deep Link) |
| :--- | :--- | :--- | :--- | :--- |
| `DEBT_PAYMENT_REPORTED` | Đại lý gửi báo đã chuyển khoản thanh toán nợ từ mobile (`reportMobilePayment`) | Chủ đại lý | **Đã tiếp nhận báo thanh toán công nợ**<br>Khoản thanh toán `{amount}` đang chờ kế toán đối soát và xác nhận. | `Debt` |
| `DEBT_PAYMENT_APPROVED` | Kế toán duyệt giao dịch thanh toán / điều chỉnh nợ (`DebtTransactionService.approveTransaction`) | Chủ đại lý | **Thanh toán công nợ đã được duyệt**<br>Khoản thanh toán `{amount}` đã được ghi nhận giảm trừ công nợ thành công. | `Debt` |
| `DEBT_PAYMENT_REJECTED` | Kế toán từ chối giao dịch thanh toán nợ (`DebtTransactionService.rejectTransaction`) | Chủ đại lý | **Giao dịch thanh toán bị từ chối**<br>Khoản báo thanh toán `{amount}` chưa được xác nhận. Lý do: `{reason}`. | `Debt` |
| `DEBT_DUE_SOON` | Scheduler quét lúc `08:30` mỗi ngày cho các khoản công nợ còn phải thu sắp đến hạn (mốc **còn 3 ngày** và **còn 1 ngày**) | Chủ đại lý | **Nhắc nhở sắp đến hạn công nợ**<br>Đơn hàng #{orderCode} có khoản công nợ `{remainingAmount}` sẽ đến hạn vào ngày `{dueDate}` (còn `{daysLeft}` ngày). | `Debt` |
| `DEBT_OVERDUE` | Đơn hàng chuyển sang nợ quá hạn (`DebtOverdueScheduler` / `CreditService.processOverdue`) | Chủ đại lý | **Cảnh báo công nợ quá hạn #{orderCode}**<br>Khoản nợ `{overdueAmount}` đã quá hạn thanh toán (hết thời gian ân hạn) và bắt đầu tính lãi phạt. Vui lòng thanh toán sớm. | `Debt` |
| `DEBT_INTEREST_CHARGED` | `InterestScheduler` chạy `00:00` cộng lãi quá hạn (chỉ gửi 1 bản tóm tắt/đại lý/ngày nếu có phát sinh lãi > 0 để tránh spam) | Chủ đại lý | **Thông báo phát sinh lãi quá hạn**<br>Hôm nay phát sinh `{dailyInterest}` tiền lãi quá hạn cho `{count}` đơn hàng. Tổng lãi tích lũy: `{totalAccrued}`. | `Debt` |
| `GUARANTEE_APPROVED` | Kế toán duyệt nạp / rút Tiền bảo lãnh TBL (`GuaranteeDepositService.approveGuaranteeTransaction`) | Chủ đại lý | **Cập nhật Tiền bảo lãnh (TBL)**<br>Giao dịch `{Nạp/Giảm}` tiền bảo lãnh `{amount}` đã được phê duyệt. | `Debt` |
| `GUARANTEE_REJECTED` | Kế toán từ chối giao dịch TBL (`GuaranteeDepositService.rejectGuaranteeTransaction`) | Chủ đại lý | **Giao dịch Tiền bảo lãnh bị từ chối**<br>Giao dịch TBL `{amount}` chưa được duyệt. Lý do: `{reason}`. | `Debt` |
| `GUARANTEE_OFFSET_EXECUTED` | Hệ thống tự động cấn trừ TBL lúc `23:00` (`CreditV9Scheduler`) hoặc khi chuyển đổi loại hình | Chủ đại lý | **Đã cấn trừ công nợ từ Tiền bảo lãnh**<br>Hệ thống đã tự động cấn trừ `{offsetAmount}` từ Tiền bảo lãnh để thanh toán nợ đến hạn. | `Debt` |
| `CREDIT_LIMIT_UPDATED` | Hạn mức tín dụng / kỳ hạn nợ mới có hiệu lực (`CustomerCreditSettingService`) | Chủ đại lý | **Cập nhật hạn mức công nợ**<br>Hạn mức tín dụng mới của bạn là `{creditLimit}` với kỳ hạn `{termDays}` ngày. | `Debt` |

---

### 3.4. Chức năng Quản lý & Chủ động Push Thông báo từ Web Admin (`category = PROMOTION | SYSTEM`) *(MỚI v1.1)*

Cho phép Quản trị viên / Marketing / Kế toán chủ động tạo, lên lịch, gửi và theo dõi hiệu quả các chiến dịch thông báo gửi tới App Mobile khách hàng tại trang **`/admin/notifications`**:

#### A. Nhóm chức năng Quản lý Chiến dịch (`Notification Campaigns`)
1. **Tạo & Sửa chiến dịch thông báo:**
   - **Thông tin cơ bản:** Tiêu đề push (`title`), Mô tả ngắn hiển thị ngoài màn hình khóa (`body`), Nội dung chi tiết (`detailContent`), Ảnh bìa / thumbnail (`imageUrl` — tải lên qua `/api/upload/image`), Phân loại (`PROMOTION` Khuyến mãi / `SYSTEM` Thông báo hệ thống / `ORDER` / `DEBT`).
   - **Chọn đối tượng nhận (Target Audience):**
     - `ALL_AGENCIES`: Tất cả đại lý đang hoạt động (`ACTIVE`).
     - `BY_AGENCY_TYPE`: Chọn riêng **Khách sỉ (`WHOLESALE`)** hoặc **Khách lẻ (`RETAIL`)**.
     - `SPECIFIC_AGENCIES`: Tìm kiếm & chọn đích danh 1 hoặc nhiều đại lý cụ thể (theo tên, mã, SĐT).
   - **Đính kèm nội dung & Liên kết tương tác (Rich Attachments & Deep Links):**
     - **Đính kèm danh sách sản phẩm (`attachedProductIds`):** Tìm kiếm & chọn nhiều sản phẩm nổi bật (VD: 5 sản phẩm Flash Sale). Khi khách mở thông báo trên Mobile, hiển thị trực tiếp thẻ các sản phẩm này kèm **giá đại lý áp dụng** và nút **Xem chi tiết / Thêm vào giỏ**.
     - **Đính kèm danh sách danh mục (`attachedCategoryIds`):** Chọn 1 hoặc nhiều danh mục sản phẩm. Trên Mobile hiển thị các thẻ danh mục (chạm vào mở thẳng danh sách sản phẩm thuộc danh mục đó `CategoryProducts`).
     - **Liên kết chương trình khuyến mãi (`linkedPromotionId` / `linkedPromotionType`):** Chọn liên kết tới **Chương trình Khuyến mãi (`PROMOTION`)**, **Chiết khấu doanh số (`REBATE`)**, hoặc **Khuyến khích kích hoạt (`ACTIVATION_INCENTIVE`)** đang hoạt động $\rightarrow$ hiển thị thẻ CTKM nổi bật kèm nút CTA nhảy thẳng màn `Promotions` / `AgencyRebate`.
     - **Liên kết tùy chọn (`actionType` + `actionTarget`):** Hỗ trợ thêm nhảy tới màn hình bất kỳ (`SCREEN`) hoặc mở liên kết web ngoài (`URL`).
2. **Chế độ phát hành:**
   - **Lưu nháp (`DRAFT`):** Soạn sẵn, có khung **Preview mô phỏng thông báo Mobile** ngay bên phải form.
   - **Gửi ngay (`SENT`):** Phát sóng ngay lập tức (lưu lịch sử thông báo cho từng đại lý + đẩy Expo Push bất đồng bộ theo batch 100 token/lần).
   - **Hẹn giờ gửi (`SCHEDULED`):** Chọn ngày giờ gửi (`scheduledAt`) $\rightarrow$ hệ thống tự động gửi đúng giờ (có thể hủy lịch `CANCELLED` trước giờ gửi).
   - **Nhân bản (`Duplicate`):** Tạo nhanh chiến dịch mới từ chiến dịch đã gửi.
3. **Báo cáo & Theo dõi hiệu quả chiến dịch:**
   - Thống kê trực quan theo từng chiến dịch: **Tổng người nhận**, **Đã đẩy Push thành công / lỗi / chưa có token**, **Số người đã đọc** và **Tỷ lệ mở (`Open Rate %`)**.
4. **Tab Lịch sử thông báo hệ thống (System Notification Logs):**
   - Xem toàn bộ lịch sử thông báo đã gửi (cả tự động từ 3 luồng Đăng ký/Đơn hàng/Công nợ lẫn chiến dịch thủ công), lọc theo đại lý, nhóm sự kiện, trạng thái đọc và trạng thái Push (`SENT`/`FAILED`/`SKIPPED`).

#### B. Trải nghiệm tương ứng trên Mobile App *(MỚI v1.1)*
- Thêm tab lọc **Khuyến mãi (`PROMOTION`)** trong `NotificationsScreen`.
- Bổ sung màn hình **`NotificationDetailScreen`**:
  - Khi thông báo có **ảnh bìa**, **nội dung chi tiết**, **danh sách sản phẩm đính kèm**, **danh sách danh mục**, hoặc **thẻ chương trình khuyến mãi** $\rightarrow$ chạm vào thông báo (từ danh sách, Toast, hoặc OS Push) sẽ mở **`NotificationDetailScreen`** hiển thị trọn vẹn nội dung + danh sách sản phẩm (mua ngay / thêm giỏ) + danh mục + nút CTA chuyển tới CTKM!
  - Nếu thông báo là sự kiện nghiệp vụ đơn thuần (VD: `ORDER_DELIVERING`, `DEBT_OVERDUE`) không có danh sách đính kèm $\rightarrow$ nhảy thẳng tới màn hình đích (`OrderDetail`, `Debt`, `AccountTypeSwitch`) như thiết kế v1.0.

---

## 4. Quy tắc nghiệp vụ & Edge Cases

1. **Đảm bảo tính toàn vẹn Transaction (Zero-Impact Guarantee):**
   - Gửi thông báo (đặc biệt là HTTP call ra Expo Push API) **tuyệt đối không được làm lỗi hoặc chậm** giao dịch nghiệp vụ gốc (tạo đơn, duyệt nợ, duyệt đại lý).
   - Mọi luồng gửi Push phải chạy bất đồng bộ (`@Async`) sau khi transaction DB gốc đã commit (`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`).
2. **Chống gửi trùng thông báo định kỳ (Idempotency / Deduplication):**
   - Với `DEBT_DUE_SOON` (mốc 3 ngày, 1 ngày) và `DEBT_INTEREST_CHARGED` (tóm tắt theo ngày): dùng trường `dedup_key` (VD: `DEBT_DUE_SOON:ORDER_123:D3`, `DEBT_INTEREST:AGENCY_45:2026-12-01`) có unique constraint/check để đảm bảo chạy lại scheduler hay restart server không gửi lặp.
3. **Phân quyền hiển thị cho Nhân viên đại lý (`AgencyStaff`):**
   - Chủ đại lý (`AGENCY`) nhận đầy đủ cả 3 nhóm: `REGISTRATION`, `ORDER`, `DEBT`.
   - Nhân viên đại lý (`AGENCY_STAFF`): chỉ nhận các thông báo thuộc nhóm `ORDER` cho đơn hàng do chính mình tạo hoặc được phân quyền (không tự động lộ thông tin nhạy cảm về công nợ / tiền bảo lãnh của chủ đại lý).
4. **Hành vi khi đăng xuất & đổi thiết bị:**
   - Khi đăng nhập thành công trên Mobile $\rightarrow$ đăng ký `expoPushToken` gắn với `(recipientType, recipientId)`.
   - Nếu cùng một thiết bị đăng nhập sang tài khoản khác $\rightarrow$ ghi đè (re-assign) chủ sở hữu của `expoPushToken` đó sang tài khoản mới để tránh bắn nhầm thông báo của tài khoản cũ!
   - Khi đăng xuất (`logout()`) $\rightarrow$ gọi `DELETE /api/notifications/device-tokens` để ngừng gửi push về thiết bị đó và xóa sạch state thông báo trong bộ nhớ.
5. **Hỗ trợ cả Expo Go lẫn Build APK/IPA:**
   - Khi chạy trên trình giả lập không có Push Token hoặc người dùng từ chối quyền thông báo hệ điều hành: app vẫn hoạt động bình thường không báo lỗi crash, và **In-App Notification Center + Foreground Polling** vẫn cập nhật đầy đủ 100%.

---

## 5. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

- **Liên kết Module khác:**
  - `modules/agency` (`AgencyService`, `AuthController`): Bắn event đăng ký, duyệt/từ chối đại lý, chuyển đổi loại hình; cung cấp danh sách đại lý cho bộ lọc đối tượng chiến dịch.
  - `modules/order` (`OrderService`, `OrderTimeoutScheduler`): Bắn event vòng đời đơn hàng và thanh toán đơn.
  - `modules/credit` (`CreditService`, `DebtTransactionService`, `GuaranteeDepositService`, `DebtSettlementEngine`, `CustomerCreditSettingService`, `DebtOverdueScheduler`, `InterestScheduler`, `CreditV9Scheduler`): Bắn event công nợ, quá hạn, lãi phạt, bảo lãnh, hạn mức.
  - `modules/product` (`ProductRepository`, `CategoryRepository`, `ProductService`): Cung cấp dữ liệu sản phẩm/danh mục (kèm giá đại lý) khi Admin chọn đính kèm và khi Mobile mở `NotificationDetailScreen`.
  - `modules/promotion` & `modules/rebate`: Cung cấp danh sách CTKM / Chiết khấu để liên kết trong chiến dịch thông báo.
  - `frontend/src/app/admin/notifications` & `Sidebar.tsx`: Giao diện Web Admin quản lý chiến dịch, soạn/hẹn giờ/push thông báo và xem lịch sử.
  - `mobile/src/context/AuthContext.tsx` & `NotificationContext.tsx`: Đồng bộ đăng ký/hủy Push Token theo vòng đời login/logout.
- **Liên kết API:**
  - **Mobile APIs:** `GET /api/notifications`, `GET /api/notifications/{id}/detail`, `GET /api/notifications/unread-count`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`, `POST/DELETE /api/notifications/device-tokens`.
  - **Admin Campaign & Management APIs:** `GET/POST/PUT/DELETE /api/admin/notifications/campaigns`, `POST /api/admin/notifications/campaigns/{id}/send`, `POST /api/admin/notifications/campaigns/{id}/cancel`, `POST /api/admin/notifications/campaigns/{id}/duplicate`, `GET /api/admin/notifications/logs`, `GET /api/admin/notifications/stats`.
- **Liên kết Database Schema:**
  - Thêm 3 bảng mới trong PostgreSQL `vinago_db`: `notification_campaigns`, `notifications` (có FK `campaign_id`), và `notification_device_tokens`.
- **Dữ liệu đầu ra (Output Data / Events):**
  - Bản ghi lưu trữ trong `notifications` trả về dạng JSON chuẩn cho Mobile (`NotificationDTO` & `NotificationDetailDTO` chứa danh sách sản phẩm/danh mục/CTKM đính kèm).
  - Payload JSON đẩy theo lô (batch 100 token) qua **Expo Push API** (`https://exp.host/--/api/v2/push/send`) kèm `data: { notificationId, campaignId, category, eventCode, referenceType, referenceId, deepLinkScreen, hasRichContent }`.
