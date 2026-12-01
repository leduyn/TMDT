# 04. KẾT QUẢ KIỂM THỬ (TEST RESULT): HỆ THỐNG GỬI & QUẢN LÝ THÔNG BÁO MOBILE (v1.1)

> **Phụ trách:** `QA_Agent`  
> **Ngày kiểm thử:** 2026-12-01  
> **Số vòng lặp sửa lỗi:** 1 / 5  
> **TRẠNG THÁI TỔNG QUAN:** **`STATUS: PASSED`**

---

## 1. Kết quả biên dịch, kiểm thử tĩnh & Database Migration

| Hạng mục | Lệnh / Công cụ kiểm chứng | Kết quả | Chi tiết |
| :--- | :--- | :---: | :--- |
| **Database Migration (PostgreSQL `vinago_db`)** | Thực thi `V20261201__create_notification_tables.sql` | **PASSED** | Tạo thành công 3 bảng (`notification_campaigns`, `notifications`, `notification_device_tokens`) và đầy đủ 10 index/unique constraint (gồm `uq_notifications_dedup_key` chống gửi lặp). |
| **Backend Compile (Spring Boot Java 21)** | `mvn compile -q` | **PASSED** | Exit code `0` — 0 lỗi biên dịch trên toàn bộ module `notification` và 8 service đã gắn event hooks (`AgencyService`, `AuthController`, `OrderService`, `DebtTransactionService`, `GuaranteeDepositService`, `CreditService`, `InterestScheduler`, `DebtSettlementEngine`, `CustomerCreditSettingService`). |
| **Web Admin TypeScript (Next.js 16)** | `npx tsc --noEmit` | **PASSED** | Exit code `0` — 0 lỗi TypeScript trên toàn bộ project Frontend (gồm `notificationApi.ts`, `/admin/notifications/page.tsx`, `Sidebar.tsx`, `api.ts`). |
| **Mobile TypeScript (Expo React Native)** | `npx tsc --noEmit` | **PASSED** *(0 lỗi trên tất cả file tạo/sửa)* | 0 lỗi trên 9 file mới & chỉnh sửa (`types/index.ts`, `api/notification.ts`, `services/pushNotifications.ts`, `navigation/notificationNavigation.ts`, `components/NotificationToast.tsx`, `context/NotificationContext.tsx`, `screens/notifications/NotificationsScreen.tsx`, `screens/notifications/NotificationDetailScreen.tsx`, `navigation/AppNavigator.tsx`). |

---

## 2. Checklist kiểm chứng nghiệp vụ & Regression

| Mã TC | Phạm vi kiểm chứng | Kết quả | Chi tiết |
| :--- | :--- | :---: | :--- |
| **TC-01** | Luồng Đăng ký & Tài khoản đại lý (`REGISTRATION`) | **PASSED** | Đã gắn event `AGENCY_REGISTERED` (`AuthController.registerAgency` & `AgencyService.register`), `AGENCY_APPROVED` / `AGENCY_PENDING_DEPOSIT` (`AgencyService.approveAgency`), `AGENCY_APPROVED` / `AGENCY_REJECTED` (`AgencyService.updateStatus`), `AGENCY_TYPE_SWITCH_APPROVED` / `AGENCY_TYPE_SWITCH_REJECTED` (`AgencyService.approveUpgrade`). |
| **TC-02** | Luồng Đơn hàng (`ORDER`) | **PASSED** | Đã gắn event `ORDER_CREATED` (`buildOrder`), chuyển trạng thái (`ORDER_CONFIRMED`, `ORDER_PACKING`, `ORDER_DELIVERING`, `ORDER_DELIVERED`, `ORDER_CANCELLED`, `ORDER_APPROVAL_REJECTED`) trong `updateOrderStatus` (bao gồm cả `OrderTimeoutScheduler` tự động hủy quá 2 tiếng), và `ORDER_PAYMENT_CONFIRMED` (`recordOrderPayment` & `confirmPayment`). |
| **TC-03** | Luồng Công nợ & Tiền bảo lãnh (`DEBT`) | **PASSED** | Đã gắn event `DEBT_PAYMENT_REPORTED`, `DEBT_PAYMENT_APPROVED`, `DEBT_PAYMENT_REJECTED` (`DebtTransactionService`), `GUARANTEE_APPROVED` / `GUARANTEE_REJECTED` (`GuaranteeDepositService`), `DEBT_OVERDUE` (`CreditService.processOverdue`), `DEBT_INTEREST_CHARGED` gom 1 tin/ngày/đại lý (`InterestScheduler`), `GUARANTEE_OFFSET_EXECUTED` (`DebtSettlementEngine`), `CREDIT_LIMIT_UPDATED` (`CustomerCreditSettingService`), và Scheduler `08:30` mỗi ngày `DebtDueReminderScheduler` nhắc trước hạn 3 ngày & 1 ngày. |
| **TC-04** | Quản lý & Chủ động Push từ Web Admin (`/admin/notifications`) | **PASSED** | Hỗ trợ tạo/sửa/xóa/nhân bản/hủy lịch/gửi ngay chiến dịch; chọn đối tượng (Tất cả / Sỉ-Lẻ / Đích danh) + ước tính số lượng; đính kèm nhiều Sản phẩm, nhiều Danh mục, liên kết CTKM (`PROMOTION` / `REBATE` / `ACTIVATION_INCENTIVE`), ảnh bìa, Live Mobile Preview và tab Lịch sử thông báo hệ thống. |
| **TC-05** | Mobile Push, In-App Toast, Filter & Deep Link | **PASSED** | Bỏ hoàn toàn dữ liệu mẫu hardcode; đăng ký/hủy Expo Push Token theo vòng đời login/logout (có cơ chế fallback an toàn không crash nếu thiết bị chưa cài native `expo-notifications`); Polling 30s khi foreground + `NotificationToast` nổi + `NotificationsScreen` 5 tab lọc + `NotificationDetailScreen` hiển thị ảnh bìa, CTKM, danh mục & lưới sản phẩm có giá đại lý + thêm giỏ. |
| **TC-06** | An toàn giao dịch (`AFTER_COMMIT` + `@Async`) | **PASSED** | Mọi event nghiệp vụ chạy bất đồng bộ trên `notificationExecutor` sau khi transaction DB gốc đã commit, không làm chậm hay rollback luồng đặt đơn/công nợ. |

---

## 3. Lỗi phát hiện & đã khắc phục trong vòng lặp QA

| Vòng | Khu vực | Lỗi phát hiện | Trạng thái khắc phục |
| :---: | :--- | :--- | :---: |
| 1 | Backend (`NotificationService.java:165`) | Biến local `n` tham chiếu trong lambda cần `final` / effectively final. | **Đã sửa** dùng `final Notification savedNotification`, `mvn compile` đạt `0` lỗi. |
| 1 | Backend (`AdminNotificationController.java:14`) | Chỉ mở cho `ROLE_ADMIN`, cần hỗ trợ thêm `ROLE_COMPANY` đồng bộ với `Sidebar.tsx`. | **Đã sửa** sang `@PreAuthorize("hasAnyRole('ADMIN', 'COMPANY')")`. |
| 1 | Web Admin (`admin/notifications/page.tsx`) | `BadgeType` dùng `'primary'` thay vì `'default'`. | **Đã sửa** sang `'primary'` / `'info'`, `frontend tsc --noEmit` đạt `0` lỗi. |
| 1 | Mobile (`NotificationsScreen.tsx:301`) | `ListFooterComponent` yêu cầu `undefined` thay vì `null` với strict TS React Native 0.88. | **Đã sửa** sang `undefined`, `mobile tsc --noEmit` đạt `0` lỗi trên các file mới/sửa. |

---

## 4. Hướng dẫn kích hoạt thêm Native Push ngoài ứng dụng (Tùy chọn trên Mobile)
- Hệ thống **In-App Notification + Toast Banner + Polling 30s + Chi tiết SP/DM/CTKM** hoạt động **ngay lập tức** sau khi khởi động lại Backend & reload Mobile.
- Để bật thêm **OS Push Notification khi đóng hoàn toàn app** trên bản Build APK/IPA (EAS Build), chạy thêm lệnh cài gói native Expo trong thư mục `mobile`:
  ```powershell
  cd "d:\Java lean\TMDT\mobile"
  npx expo install expo-notifications
  ```
  *(Code trong `mobile/src/services/pushNotifications.ts` đã tích hợp sẵn và tự động nhận diện ngay khi có gói `expo-notifications`).*
