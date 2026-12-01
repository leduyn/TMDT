# 02. THIẾT KẾ KIẾN TRÚC KỸ THUẬT: HỆ THỐNG GỬI & QUẢN LÝ THÔNG BÁO (NOTIFICATION) ĐẾN APP MOBILE

> **Phụ trách:** `Architect_Agent`  
> **Dựa trên:** `Docs/He_Thong_Thong_Bao_Mobile/01_Feature_Spec.md` (v1.1)  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval — v1.1)

### 📝 Lịch sử cập nhật (Changelog)
| Phiên bản | Ngày | Phân loại | Nội dung thay đổi |
| :---: | :---: | :---: | :--- |
| `v1.0` | 2026-12-01 | Tính năng mới | Thiết kế kiến trúc Event-Driven 3 luồng tự động (Đăng ký, Đơn hàng, Công nợ) + Expo Push Service + Mobile Context. |
| `v1.1` | 2026-12-01 | `[MAJOR CHANGE]` | Bổ sung bảng `notification_campaigns`, `NotificationCampaignService` + `NotificationCampaignScheduler` (gửi ngay/hẹn giờ theo batch), API `GET /api/notifications/{id}/detail` nạp động danh sách sản phẩm (kèm giá đại lý) / danh mục / CTKM đính kèm, Web Admin `/admin/notifications`, và `NotificationDetailScreen` trên Mobile. |

---

## 1. Kiến trúc tổng thể & Luồng dữ liệu (System Architecture & Data Flow)

Sử dụng mô hình **Spring Domain Event (`AFTER_COMMIT`) + Bất đồng bộ (`@Async`) + 2 kênh phân phối (Persistent In-App API + Expo Push Service)**:

```mermaid
flowchart TD
    subgraph Domain["1. Nghiệp vụ gốc (Spring Services & Schedulers)"]
        A1["AgencyService / AuthController<br/>(Đăng ký, Duyệt, Đổi sỉ/lẻ)"]
        A2["OrderService / OrderTimeoutScheduler<br/>(Tạo, Duyệt, Giao, Hủy, Thanh toán)"]
        A3["CreditService / DebtTransaction / Guarantee<br/>DebtOverdue / Interest / DebtDueSoon Scheduler"]
    end

    A1 & A2 & A3 -->|"publishEvent(NotificationTriggerEvent)"| B["NotificationEventListener<br/>@TransactionalEventListener(AFTER_COMMIT)<br/>@Async('notificationExecutor')"]

    B --> C["NotificationDispatchService"]
    C --> D{"Kiểm tra dedup_key<br/>(chống trùng lặp)"}
    D -- "Đã tồn tại" --> X["Bỏ qua (Idempotent)"]
    D -- "Hợp lệ" --> E["Lưu bảng notifications<br/>(PostgreSQL)"]

    E --> F["Truy vấn notification_device_tokens<br/>đang active của người nhận"]
    F --> G{"Có Expo Push Token?"}
    G -- "Không" --> H["Cập nhật push_status = SKIPPED"]
    G -- "Có" --> I["ExpoPushClient<br/>POST https://exp.host/--/api/v2/push/send"]
    I --> J{"Kết quả từ Expo?"}
    J -- "ok" --> K["push_status = SENT"]
    J -- "DeviceNotRegistered" --> L["Vô hiệu hóa token (active=false)<br/>push_status = FAILED"]

    subgraph Mobile["2. Mobile App (Expo React Native)"]
        M1["OS Push Notification<br/>(App đóng / nền)"]
        M2["In-App Toast + Badge<br/>(Foreground Listener + Polling 30s)"]
        M3["NotificationsScreen<br/>(Lọc nhóm, Đọc tất cả, Deep Link)"]
    end

    I --> M1
    E -. "GET /api/notifications" .-> M2 & M3
    M1 & M2 & M3 -->|"Chạm thông báo"| N["Deep Link Navigator<br/>(OrderDetail / Debt / AccountTypeSwitch / Profile)"]
```

### Tại sao chọn kiến trúc này?
1. **Không làm chậm hoặc gây lỗi nghiệp vụ gốc:** Mọi xử lý lưu thông báo và gọi HTTP tới Expo Push API chạy sau khi transaction DB gốc đã commit (`AFTER_COMMIT`) trên thread pool riêng (`notificationExecutor`). Nếu mất mạng hoặc Expo lỗi, đơn hàng/công nợ vẫn thành công 100%.
2. **Tương thích hoàn hảo với cả Expo Go và EAS Build:** Dùng trực tiếp **Expo Push API** (chỉ cần HTTP `RestClient`/`RestTemplate` sẵn có trong Spring Boot, không cần thêm thư viện nặng hay file khóa Firebase Admin SDK để chạy thử ngay).
3. **Chính xác theo mô hình 3 loại tài khoản hiện tại của dự án:** Hỗ trợ phân tách `AGENCY` (Chủ đại lý), `AGENCY_STAFF` (Nhân viên đại lý) và `USER` (Admin/User thường) khớp 100% với `AgencyUserDetails` và `UserDetailsImpl`.

---

## 2. Thiết kế Cơ sở dữ liệu (Database Schema — PostgreSQL)

File migration: `backend/src/main/resources/db/migration/V20261201__create_notification_tables.sql`

### 2.0. Bảng `notification_campaigns` *(MỚI v1.1 — Chiến dịch chủ động Push từ Web Admin)*
```sql
CREATE TABLE IF NOT EXISTS notification_campaigns (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    detail_content TEXT,                          -- Nội dung chi tiết hiển thị trong NotificationDetailScreen
    image_url VARCHAR(500),                       -- Ảnh bìa / thumbnail chiến dịch
    category VARCHAR(30) NOT NULL DEFAULT 'PROMOTION', -- PROMOTION | SYSTEM | ORDER | DEBT | REGISTRATION

    -- Đối tượng nhận thông báo (Target Audience)
    target_type VARCHAR(30) NOT NULL DEFAULT 'ALL_AGENCIES', -- ALL_AGENCIES | BY_AGENCY_TYPE | SPECIFIC_AGENCIES
    target_agency_type VARCHAR(20),               -- WHOLESALE | RETAIL (khi target_type = BY_AGENCY_TYPE)
    target_agency_ids_json TEXT,                  -- JSON array Long: [12, 45, 78] (khi target_type = SPECIFIC_AGENCIES)

    -- Đính kèm nội dung & Liên kết tương tác (Rich Attachments & Action)
    action_type VARCHAR(30) NOT NULL DEFAULT 'NONE', -- NONE | PRODUCT_LIST | CATEGORY_LIST | PROMOTION | URL | SCREEN
    action_target VARCHAR(500),                   -- URL ngoài hoặc tên Screen (khi action_type = URL | SCREEN)
    attached_product_ids_json TEXT,               -- JSON array Long: danh sách sản phẩm đính kèm
    attached_category_ids_json TEXT,              -- JSON array Long: danh sách danh mục đính kèm
    linked_promotion_type VARCHAR(30),            -- PROMOTION | REBATE | ACTIVATION_INCENTIVE
    linked_promotion_id BIGINT,                   -- ID chương trình khuyến mãi / chiết khấu liên kết

    -- Vòng đời phát hành & Thống kê
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',  -- DRAFT | SCHEDULED | SENDING | SENT | CANCELLED | FAILED
    scheduled_at TIMESTAMP,                       -- Thời điểm hẹn giờ gửi (null nếu gửi ngay)
    sent_at TIMESTAMP,
    total_recipients INTEGER NOT NULL DEFAULT 0,
    sent_push_count INTEGER NOT NULL DEFAULT 0,
    failed_push_count INTEGER NOT NULL DEFAULT 0,
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notif_campaigns_status_sched
    ON notification_campaigns (status, scheduled_at);
```

### 2.1. Bảng `notifications`
```sql
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    campaign_id BIGINT REFERENCES notification_campaigns(id) ON DELETE SET NULL, -- Liên kết chiến dịch (null nếu là tự động)
    recipient_type VARCHAR(30) NOT NULL,          -- AGENCY | AGENCY_STAFF | USER
    recipient_id BIGINT NOT NULL,                 -- agency.id | agency_staff.id | users.id
    agency_id BIGINT,                             -- phụ trợ tra cứu theo đại lý
    category VARCHAR(30) NOT NULL,                -- REGISTRATION | ORDER | DEBT | PROMOTION | SYSTEM
    event_code VARCHAR(80) NOT NULL,              -- VD: ORDER_CONFIRMED, DEBT_OVERDUE, CAMPAIGN_PUSH
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    image_url VARCHAR(500),                       -- Ảnh thumbnail hiển thị trong card thông báo
    has_rich_content BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE nếu mở NotificationDetailScreen (có SP/DM/CTKM/detail)
    reference_type VARCHAR(50),                   -- ORDER | AGENCY | DEBT_TRANSACTION | OVERDUE_DEBT | GUARANTEE | TYPE_SWITCH | CAMPAIGN | PROMOTION | PRODUCT | CATEGORY
    reference_id BIGINT,                          -- ID thực thể để Deep Link
    metadata_json TEXT,                           -- JSON phụ: { orderCode, amount, status, deepLinkScreen, actionType, actionTarget }
    dedup_key VARCHAR(150),                       -- Chống gửi lặp cho scheduler (VD: DEBT_DUE_SOON:102:D3)
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMP,
    push_status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING | SENT | FAILED | SKIPPED
    push_error TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
    ON notifications (recipient_type, recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
    ON notifications (recipient_type, recipient_id, is_read);

CREATE INDEX IF NOT EXISTS idx_notifications_campaign_read
    ON notifications (campaign_id, is_read)
    WHERE campaign_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_dedup_key
    ON notifications (dedup_key)
    WHERE dedup_key IS NOT NULL;
```

### 2.2. Bảng `notification_device_tokens`
```sql
CREATE TABLE IF NOT EXISTS notification_device_tokens (
    id BIGSERIAL PRIMARY KEY,
    recipient_type VARCHAR(30) NOT NULL,          -- AGENCY | AGENCY_STAFF | USER
    recipient_id BIGINT NOT NULL,
    expo_push_token VARCHAR(255) NOT NULL UNIQUE, -- VD: ExponentPushToken[xxxxxx]
    platform VARCHAR(20) NOT NULL DEFAULT 'ANDROID', -- ANDROID | IOS | WEB
    device_name VARCHAR(150),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notif_tokens_recipient_active
    ON notification_device_tokens (recipient_type, recipient_id, active);
```

---

## 3. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

### 3.1. Liên kết Module Backend (Integration Points)

| Module / Class nguồn | Phương thức gắn Hook | Sự kiện bắn ra (`NotificationTriggerEvent`) |
| :--- | :--- | :--- |
| `modules/agency/service/AgencyService.java` | `register()` | `AGENCY_REGISTERED` (khi đăng ký mới thành công) |
| `modules/agency/service/AgencyService.java` | `approveAgency()` | `AGENCY_APPROVED` / `AGENCY_PENDING_DEPOSIT` / `AGENCY_REJECTED` |
| `modules/agency/service/AgencyService.java` | `approveUpgrade()` | `AGENCY_TYPE_SWITCH_APPROVED` / `AGENCY_TYPE_SWITCH_REJECTED` |
| `modules/order/service/OrderService.java` | `createOrder*()` | `ORDER_CREATED` |
| `modules/order/service/OrderService.java` | `approveOrder()`, `confirmAppPendingOrder()`, `updateOrderStatus()` | `ORDER_CONFIRMED`, `ORDER_PACKING`, `ORDER_DELIVERING`, `ORDER_DELIVERED`, `ORDER_CANCELLED` |
| `modules/order/service/OrderService.java` | `rejectApproval()` | `ORDER_APPROVAL_REJECTED` |
| `modules/order/service/OrderService.java` | `cancelOrder()`, `cancelOrderByApp()` | `ORDER_CANCELLED` |
| `modules/order/service/OrderService.java` | `confirmPayment()` | `ORDER_PAYMENT_CONFIRMED` |
| `modules/order/scheduler/OrderTimeoutScheduler.java` | Auto-cancel timeout orders | `ORDER_CANCELLED` (lý do quá hạn giữ hạn mức) |
| `modules/credit/service/DebtTransactionService.java` | `reportMobilePayment()` | `DEBT_PAYMENT_REPORTED` |
| `modules/credit/service/DebtTransactionService.java` | `approveTransaction()` | `DEBT_PAYMENT_APPROVED` |
| `modules/credit/service/DebtTransactionService.java` | `rejectTransaction()` | `DEBT_PAYMENT_REJECTED` |
| `modules/credit/service/GuaranteeDepositService.java` | `approveGuaranteeTransaction()`, `rejectGuaranteeTransaction()` | `GUARANTEE_APPROVED`, `GUARANTEE_REJECTED` |
| `modules/credit/service/CreditService.java` | `processOverdue()` | `DEBT_OVERDUE` |
| `modules/credit/service/InterestScheduler.java` | `calculateDailyInterest()` | `DEBT_INTEREST_CHARGED` (gom nhóm 1 tin/đại lý/ngày, có `dedupKey`) |
| `modules/credit/service/DebtSettlementEngine.java` | `executeAutoGuaranteeOffset()`, `executeFullGuaranteeOffsetForDowngrade()` | `GUARANTEE_OFFSET_EXECUTED` |
| `modules/credit/service/CustomerCreditSettingService.java` | `applySetting()` / `processScheduledActivations()` | `CREDIT_LIMIT_UPDATED` |
| `modules/notification/scheduler/DebtDueReminderScheduler.java` *(MỚI)* | `@Scheduled(cron = "0 30 8 * * *")` (08:30 mỗi ngày) | `DEBT_DUE_SOON` (còn 3 ngày & còn 1 ngày trước `dueDate`, có `dedupKey`) |

### 3.2. Liên kết API Endpoints (REST API Specification)

#### A. Mobile Client APIs (Yêu cầu JWT hợp lệ)
| Method | Endpoint | Mô tả | Request / Query Params | Response Payload |
| :---: | :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Lấy danh sách thông báo của tài khoản đang đăng nhập | `?category=ALL\|REGISTRATION\|ORDER\|DEBT\|PROMOTION\|SYSTEM&unreadOnly=false&page=0&size=30` | `{ content: NotificationDTO[], unreadCount: number, totalElements: number, hasMore: boolean }` |
| `GET` | `/api/notifications/{id}/detail` | *(MỚI v1.1)* Lấy chi tiết thông báo kèm dữ liệu nạp động: `detailContent`, `imageUrl`, `attachedProducts` (đã áp giá đại lý!), `attachedCategories`, `linkedPromotion` | Path `id` | `NotificationDetailDTO` |
| `GET` | `/api/notifications/unread-count` | Đếm nhanh số thông báo chưa đọc (polling badge) | — | `{ unreadCount: number }` |
| `PUT` | `/api/notifications/{id}/read` | Đánh dấu 1 thông báo đã đọc (xác thực đúng chủ sở hữu) | Path `id` | `{ id: number, read: true }` |
| `PUT` | `/api/notifications/read-all` | Đánh dấu toàn bộ thông báo của người dùng là đã đọc | `?category=...` *(tùy chọn)* | `{ updatedCount: number }` |
| `POST` | `/api/notifications/device-tokens` | Đăng ký hoặc cập nhật Expo Push Token của thiết bị | `{ expoPushToken: string, platform: "ANDROID"\|"IOS", deviceName?: string }` | `{ status: "REGISTERED" }` |
| `DELETE` | `/api/notifications/device-tokens` | Hủy đăng ký Push Token khi logout | `{ expoPushToken: string }` | `{ status: "UNREGISTERED" }` |

#### B. Admin Management & Campaign Push APIs (`@PreAuthorize("hasRole('ADMIN')")`) *(MỚI v1.1)*
| Method | Endpoint | Mô tả | Request / Query Params | Response Payload |
| :---: | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/notifications/campaigns` | Danh sách chiến dịch thông báo (kèm thống kê `readCount`, `openRate`) | `?status=...&category=...&search=...&page=0&size=20` | `Page<NotificationCampaignDTO>` |
| `GET` | `/api/admin/notifications/campaigns/{id}` | Chi tiết 1 chiến dịch kèm thông tin sản phẩm/danh mục/CTKM đã gắn | Path `id` | `NotificationCampaignDTO` |
| `POST` | `/api/admin/notifications/campaigns` | Tạo mới chiến dịch (`DRAFT`, `SCHEDULED`, hoặc gửi ngay nếu `sendNow: true`) | `NotificationCampaignRequest` | `NotificationCampaignDTO` |
| `PUT` | `/api/admin/notifications/campaigns/{id}` | Cập nhật chiến dịch (chỉ khi `DRAFT` hoặc `SCHEDULED`) | `NotificationCampaignRequest` | `NotificationCampaignDTO` |
| `DELETE` | `/api/admin/notifications/campaigns/{id}` | Xóa chiến dịch (chỉ khi `DRAFT` hoặc `CANCELLED`) | Path `id` | `204 No Content` |
| `POST` | `/api/admin/notifications/campaigns/{id}/send` | Kích hoạt phát sóng chiến dịch ngay lập tức (bất đồng bộ theo batch 100 token) | Path `id` | `NotificationCampaignDTO` |
| `POST` | `/api/admin/notifications/campaigns/{id}/cancel` | Hủy chiến dịch đang ở trạng thái hẹn giờ `SCHEDULED` | Path `id` | `NotificationCampaignDTO` |
| `POST` | `/api/admin/notifications/campaigns/{id}/duplicate` | Nhân bản thành chiến dịch Nháp mới | Path `id` | `NotificationCampaignDTO` |
| `GET` | `/api/admin/notifications/logs` | Tra cứu lịch sử toàn bộ thông báo hệ thống & chiến dịch đã bắn | `?agencyId=...&category=...&pushStatus=...&page=0&size=30` | `Page<AdminNotificationLogDTO>` |
| `GET` | `/api/admin/notifications/stats` | Thống kê tổng quan (tổng chiến dịch, tổng push gửi, tỷ lệ mở trung bình, số thiết bị đã đăng ký token) | — | `NotificationOverviewStatsDTO` |

#### C. Cơ chế phát sóng Chiến dịch theo lô (Campaign Broadcast Engine) *(MỚI v1.1)*
1. Khi Admin bấm **Gửi ngay** hoặc `NotificationCampaignScheduler` (chạy `@Scheduled(cron = "0 * * * * *")`) tìm thấy chiến dịch `SCHEDULED` có `scheduled_at <= NOW()`:
   - Chuyển trạng thái chiến dịch sang `SENDING` (khóa tránh chạy trùng).
   - Giải tập đối tượng (`target_type`):
     - `ALL_AGENCIES` $\rightarrow$ tất cả `Agency` có `status = ACTIVE`.
     - `BY_AGENCY_TYPE` $\rightarrow$ lọc thêm `type = WHOLESALE | RETAIL`.
     - `SPECIFIC_AGENCIES` $\rightarrow$ lấy theo danh sách ID chỉ định.
   - Ghi nhận hàng loạt vào bảng `notifications` (`campaign_id = campaign.id`, `has_rich_content = true` nếu có ảnh / `detailContent` / sản phẩm / danh mục / CTKM).
   - Gom toàn bộ `expo_push_token` đang `active = true` của các đại lý đích và cắt thành từng lô tối đa **100 message/request** (chuẩn giới hạn của Expo Push API) gửi song song/tuần tự qua `ExpoPushClient`.
   - Cập nhật `status = SENT`, `sent_at = NOW()`, `total_recipients`, `sent_push_count`, `failed_push_count`.

#### D. Cấu trúc `NotificationDetailDTO` (`GET /api/notifications/{id}/detail`) *(MỚI v1.1)*
```json
{
  "id": 2051,
  "campaignId": 12,
  "category": "PROMOTION",
  "eventCode": "CAMPAIGN_PUSH",
  "title": "Flash Sale tháng 12 — Giảm đến 15% nhóm sơn nội thất",
  "body": "Ưu đãi đặc biệt dành riêng cho Đại lý sỉ đến hết 15/12.",
  "detailContent": "Chương trình áp dụng cho tất cả đơn hàng đặt qua Mobile App...",
  "imageUrl": "/uploads/promo-dec.jpg",
  "actionType": "PROMOTION",
  "actionTarget": null,
  "attachedProducts": [
    { "id": 101, "name": "Sơn nội thất cao cấp 18L", "imageUrl": "...", "price": 1250000, "appliedPrice": 1062500 }
  ],
  "attachedCategories": [
    { "id": 14, "name": "Sơn nội thất", "imageUrl": "..." }
  ],
  "linkedPromotion": {
    "type": "PROMOTION",
    "id": 7,
    "name": "Siêu sale cuối năm 2026",
    "description": "Giảm trực tiếp trên đơn từ 10 triệu",
    "endDate": "2026-12-15T23:59:59"
  },
  "read": true,
  "createdAt": "2026-12-01T13:00:00"
}
```

### 3.3. Cấu trúc `NotificationDTO` (Backend $\rightarrow$ Mobile)

```json
{
  "id": 1024,
  "category": "ORDER",
  "eventCode": "ORDER_DELIVERING",
  "title": "Đơn hàng #DH20261201-005 đang được giao",
  "body": "Đơn hàng đang trên đường vận chuyển đến địa chỉ nhận hàng của bạn.",
  "type": "ORDER",
  "referenceType": "ORDER",
  "referenceId": 582,
  "deepLinkScreen": "OrderDetail",
  "metadata": {
    "orderCode": "DH20261201-005",
    "status": "DELIVERING"
  },
  "read": false,
  "createdAt": "2026-12-01T10:15:30"
}
```
*(Giữ nguyên các trường cũ `id`, `title`, `body`, `type`, `referenceId`, `read`, `createdAt` để tương thích ngược 100% với code Mobile cũ).*

### 3.4. Cấu trúc Expo Push Payload (Backend $\rightarrow$ Expo Push Service)

```json
{
  "to": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]",
  "sound": "default",
  "title": "Đơn hàng #DH20261201-005 đang được giao",
  "body": "Đơn hàng đang trên đường vận chuyển đến địa chỉ nhận hàng của bạn.",
  "priority": "high",
  "channelId": "default",
  "data": {
    "notificationId": 1024,
    "category": "ORDER",
    "eventCode": "ORDER_DELIVERING",
    "referenceType": "ORDER",
    "referenceId": 582,
    "deepLinkScreen": "OrderDetail"
  }
}
```

---

## 4. Kiến trúc phía Mobile App

1. **Thư viện bổ sung:** `expo-notifications`, `expo-device` (tương thích SDK 58).
2. **File `mobile/src/services/pushNotifications.ts`:**
   - Cấu hình `Notifications.setNotificationHandler(...)` để quyết định cách hiển thị khi app đang mở.
   - Thiết lập Android Notification Channel (`default`, importance `HIGH`, âm thanh & rung).
   - Hàm `registerForExpoPushTokenAsync()`: kiểm tra thiết bị thật (`Device.isDevice`), xin quyền người dùng, lấy `ExpoPushToken` (có bắt lỗi gracefully khi chạy giả lập hoặc trên Expo Go không hỗ trợ push Android SDK 53+).
3. **Nâng cấp `mobile/src/context/NotificationContext.tsx`:**
   - Phụ thuộc `useAuth()` (`isAuthenticated`, `token`, `user`).
   - Khi `isAuthenticated` chuyển thành `true`:
     - Tải danh sách thông báo thật từ `GET /api/notifications` (bỏ `DEFAULT_SAMPLE_NOTIFICATIONS` giả!).
     - Tự động đăng ký `expoPushToken` lên `POST /api/notifications/device-tokens`.
     - Bật polling nhẹ `GET /api/notifications/unread-count` mỗi 30 giây khi `AppState === 'active'` (nếu `unreadCount` tăng lên $\rightarrow$ tự gọi `refreshNotifications()` và hiện In-App Toast Banner cho thông báo mới nhất!).
   - Khi `isAuthenticated` chuyển thành `false` (`logout`):
     - Gọi `DELETE /api/notifications/device-tokens` với token đã lưu.
     - Xóa sạch `notifications` và `unreadCount = 0`.
4. **Deep Link Navigation (`mobile/src/navigation/notificationNavigation.ts`):**
   - Dùng `navigationRef` từ `AppNavigator.tsx` để xử lý điều hướng khi người dùng chạm vào:
     - Thông báo trong `NotificationsScreen`
     - In-App Toast Banner (`NotificationToast.tsx`)
     - OS Push Notification từ khay thông báo điện thoại.

---

## 5. Danh sách File tạo mới & chỉnh sửa

### A. Backend (Spring Boot)
| Thao tác | Đường dẫn File | Mô tả |
| :---: | :--- | :--- |
| `[NEW]` | `backend/src/main/resources/db/migration/V20261201__create_notification_tables.sql` | Tạo bảng `notifications` và `notification_device_tokens` kèm index. |
| `[MODIFY]` | `backend/src/main/java/com/anhtin/tmdt/backend/TmdtBackendApplication.java` | Thêm `@EnableAsync` + bean `notificationExecutor`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/entity/Notification.java` | Entity bảng `notifications`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/entity/NotificationDeviceToken.java` | Entity bảng `notification_device_tokens`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/entity/NotificationCategory.java` | Enum `REGISTRATION`, `ORDER`, `DEBT`, `SYSTEM`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/entity/NotificationRecipientType.java` | Enum `AGENCY`, `AGENCY_STAFF`, `USER`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/repository/NotificationRepository.java` | Query phân trang, lọc category, đếm chưa đọc, check `dedupKey`, mark all read. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/repository/NotificationDeviceTokenRepository.java` | Tra cứu token theo recipient, upsert & deactivate token hỏng. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/dto/*.java` | `NotificationDTO`, `NotificationPageResponse`, `RegisterDeviceTokenRequest`, `AdminTestNotificationRequest`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/event/NotificationTriggerEvent.java` | Domain Event mang đầy đủ metadata thông báo. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/service/ExpoPushClient.java` | HTTP Client gọi `https://exp.host/--/api/v2/push/send` kèm xử lý `DeviceNotRegistered`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/service/NotificationService.java` | CRUD đọc/đánh dấu đã đọc, đăng ký/hủy token, và `publish(...)` helper. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/service/NotificationEventListener.java` | Listener `@TransactionalEventListener(AFTER_COMMIT)` + `@Async` lưu DB & đẩy Push. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/scheduler/DebtDueReminderScheduler.java` | Scheduler `08:30` mỗi ngày nhắc nợ sắp đến hạn (3 ngày & 1 ngày). |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/entity/NotificationCampaign.java` | *(v1.1)* Entity bảng `notification_campaigns` (chiến dịch push kèm SP/DM/CTKM). |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/repository/NotificationCampaignRepository.java` | *(v1.1)* Truy vấn chiến dịch theo trạng thái, lịch hẹn gửi, bộ lọc tìm kiếm. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/service/NotificationCampaignService.java` | *(v1.1)* CRUD chiến dịch, giải tập đối tượng, phát sóng theo batch 100 token, thống kê open rate, hydrate `NotificationDetailDTO`. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/scheduler/NotificationCampaignScheduler.java` | *(v1.1)* Scheduler chạy mỗi phút tự động phát sóng các chiến dịch `SCHEDULED` đến giờ. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/controller/AdminNotificationController.java` | *(v1.1)* REST Controller `/api/admin/notifications/**` cho Web Admin. |
| `[NEW]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/notification/controller/NotificationController.java` | REST Controller `/api/notifications/**` cho Mobile App. |
| `[MODIFY]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/agency/service/AgencyService.java` | Gắn hook bắn event Đăng ký / Duyệt đại lý / Duyệt chuyển đổi loại hình. |
| `[MODIFY]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java` & `OrderTimeoutScheduler.java` | Gắn hook bắn event vòng đời đơn hàng & xác nhận thanh toán. |
| `[MODIFY]` | `backend/src/main/java/com/anhtin/tmdt/backend/modules/credit/service/*.java` (`DebtTransactionService`, `GuaranteeDepositService`, `CreditService`, `InterestScheduler`, `DebtSettlementEngine`, `CustomerCreditSettingService`) | Gắn hook bắn event công nợ, quá hạn, lãi phạt, bảo lãnh, hạn mức. |

### B. Web Admin Frontend (Next.js) *(MỚI v1.1)*
| Thao tác | Đường dẫn File | Mô tả |
| :---: | :--- | :--- |
| `[MODIFY]` | `frontend/src/lib/api.ts` | Bổ sung `adminNotificationApi` (CRUD chiến dịch, gửi ngay, hủy lịch, nhân bản, logs, stats). |
| `[NEW]` | `frontend/src/app/admin/notifications/page.tsx` | Trang Quản lý Thông báo & Push Mobile (3 khu vực: Thống kê tổng quan, Tab Chiến dịch Push + Modal/Drawer tạo & chỉnh sửa có Live Mobile Preview + chọn SP/DM/CTKM/Đại lý, Tab Lịch sử thông báo hệ thống). |
| `[MODIFY]` | `frontend/src/components/Sidebar.tsx` | Thêm mục menu **Quản lý thông báo** (`/admin/notifications`) với icon `Bell` trong nhóm Quản trị / Marketing. |

### C. Mobile App (Expo React Native)
| Thao tác | Đường dẫn File | Mô tả |
| :---: | :--- | :--- |
| `[MODIFY]` | `mobile/package.json` & `mobile/app.json` | Cài `expo-notifications`, `expo-device` và cấu hình plugin `expo-notifications`. |
| `[MODIFY]` | `mobile/src/types/index.ts` | Mở rộng `NotificationDTO` và thêm `NotificationDetailDTO`. |
| `[MODIFY]` | `mobile/src/api/notification.ts` | Bổ sung API phân trang, `getDetail(id)`, `getUnreadCount`, `markAllRead`, `registerDeviceToken`, `unregisterDeviceToken`. |
| `[NEW]` | `mobile/src/services/pushNotifications.ts` | Quản lý quyền OS Push, Android channel và lấy `ExpoPushToken`. |
| `[NEW]` | `mobile/src/navigation/notificationNavigation.ts` | Bộ định tuyến Deep Link (tự mở `NotificationDetail` khi `hasRichContent === true`, hoặc nhảy thẳng `OrderDetail` / `Debt` / `AccountTypeSwitch` / `Promotions` / `CategoryProducts`). |
| `[NEW]` | `mobile/src/components/NotificationToast.tsx` | In-App Toast Banner trượt từ trên xuống khi có thông báo mới lúc app đang mở. |
| `[NEW]` | `mobile/src/screens/notifications/NotificationDetailScreen.tsx` | *(v1.1)* Màn hình chi tiết thông báo giàu nội dung: ảnh bìa, mô tả chi tiết, thẻ CTKM liên kết, danh sách danh mục đính kèm & danh sách sản phẩm đính kèm (có giá đại lý + nút Thêm vào giỏ). |
| `[MODIFY]` | `mobile/src/context/NotificationContext.tsx` | Tích hợp thật với Backend API + Auth lifecycle + Push Listeners + Foreground Polling + Toast state. |
| `[MODIFY]` | `mobile/src/screens/notifications/NotificationsScreen.tsx` | Nâng cấp giao diện (5 filter tabs gồm cả **Khuyến mãi**, thumbnail nhỏ nếu có ảnh, icon màu sắc, chạm mở `NotificationDetail` hoặc Deep Link). |
| `[MODIFY]` | `mobile/src/navigation/AppNavigator.tsx` | Đăng ký `NotificationDetailScreen`, gắn `<NotificationToast navigationRef={navigationRef} />` và lắng nghe tap OS Push Notification. |
