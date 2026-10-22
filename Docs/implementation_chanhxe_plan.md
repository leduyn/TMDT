# Kế Hoạch Phát Triển — Lựa Chọn Chành Xe Khi Tạo Đơn Hàng

## 1. Bối cảnh nghiệp vụ

Hệ thống có 2 kênh tạo đơn: **Mobile App** và **CMS/Web**. Người dùng tạo đơn hàng và cần lựa chọn **chành xe** để vận chuyển hàng đến người mua.

Việc lựa chọn chành xe ưu tiên dựa trên **lịch sử sử dụng trước đây của người tạo đơn (employee) với người mua**, đồng thời hỗ trợ **tìm kiếm chành xe phù hợp** theo phường gửi và phường nhận trên toàn catalog.

### Luồng nghiệp vụ chính

```text
Người dùng tạo đơn hàng
        │
        ▼
Chọn Người mua
        │
        ▼
Hệ thống tìm lịch sử Người mua ↔ Chành xe (theo employee đang đăng nhập)
        │
        ├── Có chành xe từng sử dụng
        │          │
        │          ▼
        │    Hiển thị danh sách ưu tiên
        │
        └── Không có / không phù hợp
                   │
                   ▼
             Người dùng chọn "Tìm chành xe"
                   │
                   ▼
             Chọn Phường gửi (pre-fill từ hệ thống)
                   │
                   ▼
             Chọn Phường nhận
                   │
                   ▼
          Hệ thống tìm chành xe phù hợp với tuyến (toàn catalog)
                   │
                   ▼
          Người dùng chọn chành
```

## 2. Quan hệ Người mua ↔ Chành xe

Quan hệ **Many-to-Many (N-N)**:

- Một người mua có thể sử dụng nhiều chành xe.
- Một chành xe có thể phục vụ nhiều người mua.
- Một người mua có thể từng gửi hàng qua Chành A, B, C.
- Chành A cũng có thể được sử dụng để giao hàng cho nhiều người mua khác nhau.

**Phạm vi (đã xác nhận):** Danh sách **đề xuất** ban đầu chỉ tính theo **employee** đang tạo đơn (mỗi employee thấy lịch sử chành do chính mình dùng), còn **tìm kiếm** thì trên **toàn bộ catalog** chành xe.

## 3. Lịch sử sử dụng phải được ghi nhận

Mối quan hệ Người mua ↔ Chành xe không chỉ để lưu danh sách yêu thích, mà phải hình thành từ **lịch sử đơn hàng thực tế**.

Ví dụ Người mua Nguyễn Văn A đã từng giao:

| Ngày | Chành | Tuyến | Số đơn |
| ---- | ----- | ----- | -----: |
| 01/08 | Chành ABC | HCM → Cần Thơ | 5 |
| 05/08 | Chành ABC | HCM → Cần Thơ | 3 |
| 07/08 | Chành XYZ | HCM → Cần Thơ | 1 |

Khi tạo đơn mới cho Nguyễn Văn A, các chành này phải được ưu tiên hiển thị trước các chành chưa từng sử dụng.

**Thời điểm ghi nhận (đã xác nhận):** `usageCount`/`lastUsedAt` tăng **ngay khi tạo đơn**; `completedCount` chỉ tăng **khi đơn COMPLETED** — đơn hoàn tất mới trở thành lựa chọn ưu tiên chính.

## 4. Tìm kiếm chành xe theo địa chỉ

Nếu người dùng không muốn dùng chành đã từng gửi, hệ thống cho phép **Tìm chành xe khác**:

- **Điểm gửi:** Tỉnh/Thành + Phường/Xã — **pre-fill từ cấu hình mặc định của Hệ thống** (trang thiết lập), người dùng có thể đổi.
- **Điểm nhận:** Tỉnh/Thành + Phường/Xã.

Hệ thống tìm các chành xe có thông tin tuyến/địa chỉ phục vụ phù hợp.

## 5. Quy tắc "cùng phường"

> Chành xe có địa chỉ/điểm đến thuộc **cùng phường** với địa chỉ người mua.

Ví dụ người mua có địa chỉ Phường Ninh Kiều – TP. Cần Thơ; các chành có điểm đến Phường Ninh Kiều – TP. Cần Thơ được xem là phù hợp.

Dữ liệu địa chỉ phải so sánh theo **ID/code**:

```text
province_code
ward_code
```

Không dùng text `"Phường Ninh Kiều"` làm khóa so sánh. Mã code là `Long` (nguồn `provinces.open-api.vn`, hệ current v2).

## 6. Màn hình chọn Chành xe khi tạo đơn

```text
┌──────────────────────────────────────────────┐
│ NGƯỜI MUA                                    │
│ Nguyễn Văn A                                 │
│ Phường Ninh Kiều – Cần Thơ                   │
└──────────────────────────────────────────────┘

CHÀNH XE ĐÃ TỪNG SỬ DỤNG
──────────────────────────────────────────────

⭐ Chành ABC
   Đã gửi: 8 lần
   Lần gần nhất: 07/08/2026
   Tuyến: TP.HCM → Cần Thơ

   [ CHỌN ]

⭐ Chành XYZ
   Đã gửi: 3 lần
   Lần gần nhất: 05/08/2026

   [ CHỌN ]

──────────────────────────────────────────────
Không tìm thấy chành phù hợp?

[ 🔍 TÌM CHÀNH XE KHÁC ]
```

## 7. Tìm Chành xe khác

```text
┌──────────────────────────────────────────────┐
│ TÌM CHÀNH XE                                 │
│                                              │
│ Gửi từ                                       │
│ [ TP.HCM ▼ ] [ Phường Tân Sơn Nhất ▼ ]      │
│                                              │
│ Đến                                           │
│ [ Cần Thơ ▼ ] [ Phường Ninh Kiều ▼ ]        │
│                                              │
│              [ TÌM KIẾM ]                    │
└──────────────────────────────────────────────┘

KẾT QUẢ

Chành DEF
✓ Có điểm đến tại Phường Ninh Kiều
✓ Có tuyến TP.HCM → Cần Thơ

[ CHỌN ]
```

## 8. Thuật toán ưu tiên (Recommendation / Ranking)

Thứ tự ưu tiên đề xuất (chi tiết scoring ở mục 12):

1. **Priority 1** – Đã từng sử dụng cho người mua đó (theo employee).
2. **Priority 2** – Tần suất sử dụng (dùng nhiều lần hơn xếp cao hơn).
3. **Priority 3** – Thời gian sử dụng gần nhất (nếu số lần tương đương).
4. **Priority 4** – Phù hợp địa chỉ (điểm đến đúng phường người mua).
5. **Priority 5** – Tuyến phù hợp (tuyến gửi/nhận phù hợp).
6. **Priority 6** – Chành đang hoạt động (không hiển thị / xếp cuối chành đã ngừng).

## 9. Không tự động giới hạn chành xe

Nếu người mua từng dùng Chành A thì **không có nghĩa chỉ được chọn Chành A**:

```text
Người mua
   │
   ├── Chành A ⭐ Ưu tiên
   ├── Chành B ⭐ Ưu tiên
   │
   └── 🔍 Tìm chành khác
           ├── Chành C
           ├── Chành D
           └── Chành E
```

Người dùng có thể chọn theo giá cước, thời gian giao, khả năng nhận hàng, tình trạng xe, yêu cầu đặc biệt, kinh nghiệm thực tế. **Case 7** – người dùng cố tình chọn chành chưa từng dùng: được phép.

## 10. Khi người dùng chọn Chành

Khi chọn chành cho đơn hàng, hệ thống lưu:

```text
Order ──> Buyer
     ──> Transporter   (snapshot)
```

Đồng thời ghi nhận `Buyer ↔ Transporter` vào lịch sử sử dụng. Sau khi đơn hoàn tất, chành này trở thành lựa chọn ưu tiên cho người mua đó trong các đơn tiếp theo.

## 11. Snapshot tại thời điểm tạo đơn

Khi đơn được tạo, phải lưu snapshot các thông tin cần thiết (bất biến — **Case 10**: chành thay đổi thông tin sau này KHÔNG ảnh hưởng đơn cũ):

- Tên chành, mã chành.
- Người liên hệ, số điện thoại người liên hệ.
- Điểm gửi, điểm nhận (province/ward code + name).
- Biển số xe nếu đã có.
- Tài xế nếu đã có.

## 12. Triển khai cụ thể

### A. DATABASE (JPA entities — module `modules/transporter`)

> Lưu ý công nghệ: repo dùng **Java Spring Boot 3.2.5 + JPA** (không phải Prisma/Node). `ddl-auto: update` đang bật, Flyway đang tắt — các file `V*.sql` trong `backend/src/main/resources/db/migration/` là tài liệu schema tham chiếu. Sẽ tạo entity JPA (Hibernate tự tạo bảng) + file migration tham chiếu `V2026xxxx__create_transporter_tables.sql`.

#### 1. `Transporter` (`transporters`) — chành xe
`id`, `code` (unique), `name`, `shortName`, `phone`, `email`, `contactPerson`, `note`, `addressId` (nullable → `addresses`), `provinceCode` (Long), `wardCode` (Long), `status` (`ACTIVE`/`INACTIVE`), `createdAt`, `updatedAt`

#### 2. `TransporterContact` (`transporter_contacts`) — người liên hệ
`id`, `transporter` (FK), `name`, `phone`, `position`, `isPrimary`

#### 3. `TransporterRoute` (`transporter_routes`) — tuyến
`id`, `transporter` (FK), `routeName`, `originAddressId` (nullable), `originProvinceCode`, `originProvinceName`, `originWardCode` (nullable), `originWardName`, `destAddressId` (nullable), `destProvinceCode`, `destProvinceName`, `destWardCode`, `destWardName`, `deliveryDays`, `active`
> **Chưa có `price`** (đã xác nhận: giai đoạn này không tự động điền `deliveryFee` từ giá tuyến).

#### 4. `Vehicle` (`vehicles`) — xe
`id`, `transporter` (FK), `plateNumber`, `vehicleType`, `capacity`, `status`, `driverId` (nullable → `drivers`), `notes`

#### 5. `Driver` (`drivers`) — tài xế
`id`, `transporter` (FK), `name`, `phone`, `licenseNumber`, `status`

#### 6. `CustomerTransporterUsage` (`customer_transporter_usages`) — lịch sử N-N
`id`, `customer` (FK), `transporter` (FK), `createdById` (FK → user/employee), `usageCount`, `completedCount`, `lastUsedAt`
> `UNIQUE(customer_id, transporter_id, created_by_id)`. Cập nhật khi tạo đơn (`usageCount++`, `lastUsedAt=now`); `completedCount++` khi đơn COMPLETED.

#### 7. `OrderTransporter` (`order_transporters`) — snapshot 1-1 đơn
`id`, `order` (FK, unique), `transporterId` (nullable), `transporterCode`, `transporterName`, `transporterPhone`, `contactName`, `contactPhone`, `routeId`, `routeName`, `originProvinceCode/Name`, `originWardCode/Name`, `destProvinceCode/Name`, `destWardCode/Name`, `plateNumber`, `driverName`, `driverPhone`, `selectedById` (user), `selectedAt`, `status` (`PENDING_PICKUP`/`PICKED_UP`/`IN_TRANSIT`/`DELIVERED`/`CANCELLED`), `notes`
> Lưu **bản copy** mọi thông tin chành tại thời điểm tạo đơn — bất biến (Case 10).

#### 8. `TransporterSelectionLog` (`transporter_selection_logs`) — audit log
`id`, `orderId`, `customerId`, `transporterId`, `action` (`SELECTED`/`CHANGED`/`REMOVED`), `previousTransporterId`, `byUserId`, `source` (`CMS`/`Mobile`), `createdAt`

#### 9. Cấu hình điểm gửi mặc định
Thêm key vào bảng `system_config` (module `common`):
- `transport.default.pickup.provinceCode`
- `transport.default.pickup.wardCode`

Trang thiết lập CMS cho phép chỉnh sửa. Khi mở modal "Tìm chành xe", điểm gửi pre-fill từ đây.

#### 10. Address mapping
Thêm branch `"TRANSPORTER"` trong `MasterAddressService.mapAddressToEntity` (`region/service/MasterAddressService.java:107-143`) — hiện chỉ hỗ trợ `CUSTOMER`/`AGENCY`, để lưu điểm gửi/nhận của chành/tuyến vào `addresses` (có `province_code`/`ward_code`).

### B. BACKEND API (dùng chung CMS + Mobile)

#### 1. CRUD chành xe (CMS)
| Method | Path | Mô tả |
|---|---|---|
| GET/POST | `/api/transporters` | Danh sách / tạo chành |
| GET/PUT/DELETE | `/api/transporters/{id}` | Chi tiết / sửa / xóa |
| GET/POST/PUT/DELETE | `/api/transporters/{id}/contacts` | Người liên hệ |
| GET/POST/PUT/DELETE | `/api/transporters/{id}/routes` | Tuyến |
| GET/POST/PUT/DELETE | `/api/transporters/{id}/vehicles` | Xe |
| GET/POST/PUT/DELETE | `/api/transporters/{id}/drivers` | Tài xế |
| GET | `/api/transporters/{id}/history` | Lịch sử sử dụng của chành |

#### 2. Recommendation & Search (dùng chung)
- `GET /api/orders/transporter-recommendations?customerId=` → danh sách chành ưu tiên cho buyer, **lọc theo user đang đăng nhập** (employee). Trả về kèm `usageCount`, `lastUsedAt`, `score`, `reasonCodes`.
- `GET /api/transporters/search?originProvinceCode=&originWardCode=&destProvinceCode=&destWardCode=` → tìm theo điểm gửi/nhận **trên toàn catalog** (query `transporter_routes` + `transporters.status = ACTIVE`).
- `GET /api/customers/{id}/transporter-history` → lịch sử chành đã dùng của buyer.

#### 3. Tạo đơn (mở rộng)
- `OrderRequest` thêm: `transporterId`, `transporterRouteId`, `vehicleId`, `driverId` (đều tùy chọn).
- `OrderService.buildOrder()` (sau khi chọn buyer):
  - Tạo `OrderTransporter` snapshot từ transporter/route/vehicle/driver hiện tại.
  - Upsert `CustomerTransporterUsage` (theo `createdById`): `usageCount++`, `lastUsedAt=now`.
  - Ghi `TransporterSelectionLog`.
- **Không tự động điền `deliveryFee`** (giữ cơ chế nhập tay hiện tại).
- Không chọn chành → đơn vẫn tạo được (Case 7).

#### 4. Trạng thái vận chuyển
- `PUT /api/orders/{id}/transporter-status` → cập nhật `order_transporters.status`.
- Khi đơn chuyển `COMPLETED` → `completedCount++` cho cặp (buyer, transporter, employee).

#### 5. Recommendation Engine
Service riêng `TransporterRecommendationService` — **dùng chung** cho CMS và Mobile, không viết riêng thuật toán cho từng kênh.

### C. CMS (Next.js — `frontend/src`)

#### 1. Màn hình quản lý chành — `/transporters`
- Danh sách + form CRUD (tên, mã, SĐT, người liên hệ, điểm gửi mặc định, trạng thái).
- Tabs: **Thông tin / Người liên hệ / Tuyến / Xe & Tài xế / Lịch sử**.
- Chọn tỉnh/phường bằng dropdown từ `/api/address/current/provinces`, `/api/address/current/wards` (đã có).

#### 2. Trang thiết lập
- Phần "Chành xe – điểm gửi mặc định" → cập nhật `system_config` (`transport.default.pickup.*`).

#### 3. Tạo đơn — `/orders/create`
- Chèn **bước "Chọn chành xe"** giữa step 2 (Chọn Người mua) và step 3 (Chọn Sản phẩm):
  - Sau khi chọn buyer → gọi `transporter-recommendations` → hiển thị danh sách ưu tiên (sao / đã gửi N lần / lần gần nhất / tuyến) + nút [CHỌN].
  - Nút `🔍 Tìm chành xe khác` → modal 4 dropdown (Tỉnh/Phường gửi — pre-fill config; Tỉnh/Phường nhận) → kết quả kèm badge "✓ Có điểm đến tại phường X".
- Gửi kèm `transporterId`/`transporterRouteId`/`vehicleId`/`driverId` trong `orderData`.

#### 4. Chi tiết đơn — `/orders/[id]`
- Panel "Chành xe / vận chuyển": hiển thị snapshot (tên chành, người liên hệ, tuyến, biển số, tài xế) + trạng thái vận chuyển.

### D. MOBILE APP (Expo RN — `mobile/src`)

#### 1. Checkout — `CheckoutScreen.tsx`
- Sau khi chọn/khởi tạo customer → section **"Chành xe đề xuất"** (gọi chung API recommendation).
- Modal **tìm chành theo phường** (điểm gửi pre-fill từ config, điểm nhận = phường buyer mặc định).
- Gửi `transporterId` khi đặt hàng (`submitOrder` hiện tại).

#### 2. Chi tiết đơn — `OrderDetailScreen.tsx`
- Hiển thị thông tin chành (snapshot).

### E. THUẬT TOÁN RANKING (`TransporterRecommendationService`)

| Priority | Tiêu chí | Điểm |
|---|---|---|
| P1 | Đã từng dùng cho buyer (theo employee, `usageCount > 0`) | +50 (một lần) |
| P2 | Tần suất (`min(usageCount, 10) × 2`) | tối đa +20 |
| P3 | Lần dùng gần nhất: ≤ 7 ngày / ≤ 30 ngày / cũ hơn | +10 / +5 / 0 |
| P4 | Đúng phường buyer (`route.destWardCode == buyer.address.wardCode`) | +20 |
| P5 | Đúng tỉnh (`destProvinceCode` khớp, phường không khớp) | +10 |
| P6 | Chành đang hoạt động | +5 |
| — | Chành `INACTIVE` | loại khỏi đề xuất (Case 3) hoặc xếp cuối kèm nhãn "Ngừng hoạt động" |

- Trả về kèm `reasonCodes` để UI hiển thị lý do (vd: "Đã dùng 8 lần", "Đúng phường").
- Sort theo tổng điểm giảm dần, hòa điểm thì `lastUsedAt DESC`.
- Buyer chưa có `customer_address_mappings` → bỏ P4/P5 (chỉ gợi ý theo lịch sử hoặc fallback parse text `shippingAddress`).

**Xử lý các Case:**
- **Case 1**: 3 chành đã dùng → hiển thị 3 chành đó trước (P1).
- **Case 2**: chưa từng dùng → danh sách rỗng, người dùng dùng "Tìm chành xe khác".
- **Case 3**: chành đã ngừng hoạt động → không đề xuất / đánh dấu không khả dụng.
- **Case 4**: phường không khớp → không vào nhóm "phù hợp trực tiếp", chỉ xuất hiện ở kết quả tìm kiếm (xếp dưới).
- **Case 5**: vừa từng dùng vừa đúng phường → điểm cao nhất tự động.
- **Case 6**: nhiều chành cùng phù hợp → ranking theo tổng điểm.
- **Case 7**: chọn chành chưa từng dùng → cho phép.
- **Case 8/9**: N-N → đã thiết kế bảng trung gian.
- **Case 10**: snapshot bất biến → đơn cũ giữ nguyên.

### F. PERFORMANCE

#### Index (migration `V2026xxxx__create_transporter_tables.sql`)
- `customer_transporter_usages`: `(customer_id, created_by_id, usage_count DESC, last_used_at DESC)` + `UNIQUE(customer_id, transporter_id, created_by_id)`
- `transporter_routes`: `(dest_province_code, dest_ward_code)`, `(origin_province_code, origin_ward_code)`, `(transporter_id)`
- `order_transporters`: `(order_id)` UNIQUE, `(transporter_id)`
- `transporters`: `(status)`, `(code)` UNIQUE
- `orders`: đã có `(customer_id, order_date)` — đủ cho query lịch sử.

#### Query pattern
Recommendation = 2 truy vấn nhỏ (usage theo buyer+employee → nạp transporter/route; route match theo ward) rồi merge/score trong bộ nhớ — tránh join phức tạp, tránh `LIKE` trên text.

#### Cache (Redis — đã có `spring-boot-starter-data-redis`)
- `rec:transporters:{customerId}:{userId}` — TTL 5–15 phút; **invalidate** khi tạo đơn mới cho buyer đó.
- `search:routes:{originP}:{originW}:{destP}:{destW}` — TTL 1 giờ.
- Dùng `RegionCacheManager` (đã có, in-memory) cho dropdown tỉnh/phường, không query DB.

#### Audit log
- `TransporterSelectionLog` ghi mọi thay đổi chành của đơn (ai chọn, lúc nào, từ kênh nào, chành cũ → chành mới).

## 13. Các trường hợp phải xử lý (tổng hợp)

| Case | Mô tả | Xử lý |
|---|---|---|
| 1 | Người mua đã từng dùng 3 chành | Hiển thị 3 chành đó trước |
| 2 | Chưa từng dùng chành nào | Cho phép tìm theo điểm gửi/điểm nhận |
| 3 | Chành đã ngừng hoạt động | Không đề xuất / đánh dấu không khả dụng |
| 4 | Phường không khớp | Không vào nhóm phù hợp trực tiếp |
| 5 | Vừa từng dùng vừa phù hợp phường | Ưu tiên cao nhất |
| 6 | Nhiều chành cùng phù hợp | Ranking theo lịch sử/tần suất/gần nhất |
| 7 | Cố tình chọn chành chưa từng dùng | Cho phép |
| 8 | Một chành phục vụ nhiều người mua | Cho phép (N-N) |
| 9 | Một người mua dùng nhiều chành | Cho phép (N-N) |
| 10 | Thông tin chành thay đổi sau khi tạo đơn | Không thay đổi dữ liệu lịch sử của đơn (snapshot) |

## 14. Quyết định đã xác nhận với nghiệp vụ

1. **Công nghệ**: JPA entities (Spring Boot), không phải Prisma.
2. **Phạm vi đề xuất**: theo employee; tìm kiếm trên toàn catalog.
3. **Quan hệ Order ↔ Chành**: 1-1 snapshot.
4. **Thời điểm ghi lịch sử**: `usageCount` khi tạo đơn; `completedCount` khi hoàn tất.
5. **Giá tuyến**: chưa cần ở giai đoạn này (không tự điền `deliveryFee`).
6. **Điểm gửi**: cấu hình mặc định từ Hệ thống (trang thiết lập).

## 15. Phạm vi triển khai (gợi ý)

- **Phase 1 (Backend)**: Entities + repositories + CRUD chành/tuyến/xe/tài xế/liên hệ; migration tham chiếu; `system_config` pickup; branch `TRANSPORTER` trong address mapping.
- **Phase 2 (Backend)**: Recommendation Engine + API recommendation/search; mở rộng tạo đơn (snapshot + usage + audit); API transporter-status.
- **Phase 3 (CMS)**: màn hình `/transporters`, trang thiết lập, bước chọn chành trong tạo đơn, panel chi tiết đơn.
- **Phase 4 (Mobile)**: section chọn chành trong Checkout, hiển thị snapshot trong OrderDetail.
- **Phase 5 (Performance)**: index, cache Redis, audit log review.
