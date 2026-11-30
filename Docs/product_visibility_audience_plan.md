# Kế hoạch phát triển tính năng Ẩn / Hiện sản phẩm theo Đối tượng

Tài liệu thiết kế chi tiết chức năng **Ẩn / Hiện sản phẩm theo đối tượng áp dụng** cho hệ thống TMDT, tận dụng lại các dữ liệu hiện có của hệ thống (`Agency`, `Customer`, `BusinessRegion`, `LegacyProvince`/`CurrentProvince`/`ProvinceMapping`, `Category` phân cấp và pattern `AudienceEvaluatorService`).

---

## 1. Tổng quan nghiệp vụ & Mô hình Rule

Mỗi cấu hình ẩn/hiện được quản lý dưới dạng một **Quy tắc hiển thị sản phẩm (`ProductVisibilityRule`)**:

- **Hành động (`action`)**: `SHOW` (Cho phép hiển thị) hoặc `HIDE` (Ẩn sản phẩm).
- **Thời gian áp dụng**: `startDate` (bắt đầu hiệu lực) – `endDate` (kết thúc hiệu lực, có thể null nếu áp dụng vô thời hạn).
- **Trạng thái**: `active` (`true`/`false`), `channel` (`ALL` / `WEB` / `APP`).
- **Phạm vi hàng hóa áp dụng**:
  - Theo **Sản phẩm cụ thể** (`PRODUCT`), hoặc
  - Theo **Danh mục sản phẩm** (`CATEGORY` — áp dụng cho danh mục được chọn và toàn bộ danh mục con cháu của nó), hoặc
  - Theo **Toàn bộ sản phẩm** (`ALL`).
- **Đối tượng áp dụng** (một rule có thể chọn **chỉ định trực tiếp** hoặc **bộ lọc điều kiện**, hoặc kết hợp):
  1. **Chỉ định trực tiếp**:
     - Danh sách **Đại lý** (`includedAgencyIds`)
     - Danh sách **Khách hàng** (`includedCustomerIds` / `userIds`)
  2. **Bộ lọc điều kiện (5 nhóm tiêu chí)**:
     - **Khu vực kinh doanh** (`businessRegionIds` — từ `BusinessRegion`)
     - **Tỉnh/Thành trước sáp nhập** (`legacyProvinceCodes` / names — từ `LegacyProvince` / `Agency.oldProvinceName`)
     - **Tỉnh/Thành sau sáp nhập** (`currentProvinceCodes` / names — từ `CurrentProvince` / `ProvinceMapping`)
     - **Loại khách hàng** (`customerChannel`: `WHOLESALE` - Bán sỉ / `RETAIL` - Bán lẻ)
     - **Cấp bậc** (`rankLevels`: `BRONZE`, `SILVER`, `GOLD`, `DIAMOND`... từ `AgencyRanking`, và tùy chọn `customerGroupIds` nếu áp dụng cho nhóm khách hàng).

---

## 2. Cơ chế Xét khớp & Thứ tự Ưu tiên (Resolution Engine)

Khi một người dùng `U` truy cập/tìm kiếm sản phẩm `P`, hệ thống thu thập toàn bộ các rule đang `active = true` và còn hiệu lực tại thời điểm `now` (`startDate <= now <= endDate`) mà `P` thuộc phạm vi của rule đó và `U` thỏa mãn điều kiện đối tượng của rule.

### 2.1. Điều kiện khớp của một Rule với `(U, P)`
- **Phạm vi hàng hóa (`P`)**:
  - Khớp trực tiếp qua `PRODUCT` (P nằm trong danh sách sản phẩm của rule), **hoặc**
  - Khớp qua `CATEGORY` (danh mục của `P` hoặc bất kỳ danh mục cha/tổ tiên nào của `P` nằm trong danh sách danh mục của rule — ghi nhận thêm **độ sâu khớp `matchedCategoryLevel`**), **hoặc**
  - Rule áp dụng cho `ALL`.
- **Đối tượng (`U`)**:
  - **Nhánh Chỉ định trực tiếp**: Nếu rule có cấu hình `includedAgencyIds` / `includedCustomerIds` và `U` nằm trong danh sách đó → khớp với cờ `isDirectTarget = true` (nếu thuộc `includedAgencyIds` thì `isDirectAgency = true`).
  - **Nhánh Bộ lọc điều kiện**: Với các tiêu chí trong 5 nhóm điều kiện mà rule có cấu hình (không rỗng), `U` phải **thỏa mãn tất cả các tiêu chí đã cấu hình** (AND giữa các tiêu chí; OR giữa nhiều giá trị trong cùng một tiêu chí, ví dụ: Tỉnh = `[Hà Nội, Hải Phòng]`).
    - Ghi nhận **`matchedConditionCount`**: tổng số nhóm điều kiện (trong 5 nhóm) mà rule có khai báo và `U` thỏa mãn (giá trị từ `0` đến `5`).

### 2.2. Thứ tự Ưu tiên giải quyết xung đột (Precedence Order)

Khi có nhiều rule cùng khớp cho cặp `(U, P)`, hệ thống sắp xếp giảm dần theo **Vector ưu tiên 5 tầng** và lấy rule đứng đầu tiên:

| Thứ tự | Tiêu chí ưu tiên | Quy tắc so sánh |
|---|---|---|
| **1 (Cao nhất)** | **Ưu tiên theo Đại lý / Đối tượng chỉ định** | Rule **chỉ định trực tiếp Đại lý (`isDirectAgency = true`)** > Rule **chỉ định trực tiếp Khách hàng (`isDirectCustomer = true`)** > Rule **chỉ lọc theo bộ điều kiện (`false`)**. |
| **2** | **Cây Danh mục: Ngọn → Nhánh → Gốc** | Nếu xét theo phạm vi hàng hóa: **Sản phẩm cụ thể (`PRODUCT`)** > **Danh mục Ngọn** (`category.level` lớn nhất, vd cấp 3) > **Danh mục Nhánh** (cấp 2 → cấp 1) > **Danh mục Gốc** (cấp 0) > **Toàn bộ (`ALL`)**. *(Với 1 sản phẩm `P` thuộc chuỗi `Gốc (0) -> Nhánh (1) -> Ngọn (2)`, nếu 1 rule gắn nhiều danh mục cùng chứa `P`, lấy `level` sâu nhất của danh mục khớp).* |
| **3** | **Số lượng điều kiện thỏa (`matchedConditionCount`)** | Rule có **nhiều điều kiện thỏa hơn** thắng (ví dụ: thỏa 4 điều kiện > thỏa 2 điều kiện). |
| **4** | **Thời gian áp dụng gần nhất** | Rule có **`startDate` gần thời điểm hiện tại nhất** (`startDate DESC`, tức mới bắt đầu áp dụng hơn) thắng. Nếu `startDate` bằng nhau hoặc null → ưu tiên `updatedAt DESC`, sau đó `id DESC`. |
| **5 (Tie-breaker)** | **Cùng mức độ ưu tiên tuyệt đối** | Nếu vẫn trùng hoàn toàn 4 tầng trên: ưu tiên **`HIDE` thắng `SHOW`** để đảm bảo an toàn hiển thị (không lộ hàng nhạy cảm/độc quyền). |

> **Ghi chú thiết kế (Điểm cần chốt trước khi code)**:
> Bảng trên đặt **Chỉ định trực tiếp Đại lý (Tầng 1)** cao hơn **Ngọn → Nhánh → Gốc (Tầng 2)** để bám sát thứ tự *"Ưu tiên theo: đại lý, số lượng điều kiện thỏa, thời gian áp dụng gần nhất; danh mục sản phẩm ưu tiên xét từ ngọn - nhánh - gốc"*.
> Trong `Comparator`, hai tầng này được tách hàm riêng nên có thể dễ dàng cấu hình/đảo nếu nghiệp vụ muốn "Sản phẩm cụ thể > Chỉ định Đại lý > Ngọn → Nhánh → Gốc".

### 2.3. Trường hợp không có Rule nào khớp
- Nếu không có rule nào khớp với `(U, P)`, hệ thống fallback về cấu hình mặc định trên bảng `products`:
  - `status = "ACTIVE"` và `isWebVisible = true` (trên Web) hoặc `isAppVisible = true` (trên App).

---

## 3. Ánh xạ Dữ liệu Người xem (`ViewerContext`) từ Hệ thống hiện tại

Tạo `ProductVisibilityContext` kế thừa/mở rộng cách resolve từ `AudienceEvaluatorService`:

| Thuộc tính cần xét | Nguồn dữ liệu trong DB hiện tại |
|---|---|
| `agencyId` | `AgencyUserDetails.id`, `AgencyStaffUserDetails.agencyId`, hoặc `Customer.agencyId` / `UserDetailsImpl.agencyId` |
| `customerId` / `userId` | `Customer.id`, `UserDetailsImpl.id` |
| `customerChannel` (Sỉ / Lẻ) | `Agency.type` (`WHOLESALE` / `RETAIL`). Khách hàng lẻ (`USER` không gắn `Agency` hoặc `Agency.type == RETAIL`) → `RETAIL`. |
| `rankLevel` (Cấp bậc) | `AgencyRanking.rankLevel` (bản ghi tháng/năm mới nhất của `agencyId`), kết hợp `User.customerGroup.id` nếu cần. |
| `legacyProvince` (Trước sáp nhập) | Ưu tiên `Address.legacyProvinceCode` / `legacyProvinceName` (từ `AgencyAddressMapping` mặc định) hoặc `Agency.oldProvinceName`. |
| `currentProvince` (Sau sáp nhập) | Lấy từ `Address.provinceCode` / `provinceName`; nếu chưa có `Address` chuẩn hóa thì tra cứu tự động qua `ProvinceMappingRepository` từ `Agency.oldProvinceName`. |
| `businessRegion` (Khu vực KD) | Tra cứu từ `Address.wardCode` → `Ward.region` (`BusinessRegion`), hoặc qua cấu hình khu vực của tỉnh thành. |

---

## 4. Thiết kế Cơ sở dữ liệu (Flyway Migration)

Tạo migration `V20261115__create_product_visibility_rules.sql`:

1. **`product_visibility_rules`** (Bảng chính):
   - `id`, `name`, `description`, `action` (`SHOW` | `HIDE`), `channel` (`ALL` | `WEB` | `APP`), `scope_type` (`ALL` | `CATEGORY` | `PRODUCT`), `active`, `start_date`, `end_date`
   - Bộ lọc điều kiện: `customer_channels`, `rank_levels`, `customer_group_ids`, `business_region_ids`, `legacy_province_codes`, `current_province_codes`
   - `created_by`, `created_at`, `updated_at`
2. **Bảng liên kết Phạm vi & Đối tượng chỉ định**:
   - `product_visibility_rule_products` (`rule_id`, `product_id`)
   - `product_visibility_rule_categories` (`rule_id`, `category_id`)
   - `product_visibility_rule_agencies` (`rule_id`, `agency_id`)
   - `product_visibility_rule_customers` (`rule_id`, `customer_id`, `user_id`)

---

## 5. Thiết kế Backend API & Tích hợp

Tạo module `com.anhtin.tmdt.backend.modules.visibility`:

### 5.1. API Quản trị (`/api/admin/product-visibility-rules`)
- CRUD + `PATCH /{id}/toggle` + `POST /simulate` (mô phỏng kiểm tra rule thắng cuộc và giải thích chi tiết điểm ưu tiên cho cặp `(Viewer, Product)`).

### 5.2. Điểm tích hợp Runtime
1. **Danh sách & Tìm kiếm sản phẩm**: `ProductController.getAllProducts`, `getPagedProducts`, `AttributeController.facetedSearch` — lọc hàng loạt (batch evaluation + cache cây `Category`) để tránh N+1 query.
2. **Chi tiết sản phẩm (`GET /api/products/{id}`)**: Chặn truy cập nếu sản phẩm bị `HIDE` với đối tượng hiện tại (trừ `ROLE_COMPANY`/`ROLE_ADMIN`).
3. **Giỏ hàng & Đặt hàng (`CartService`, `OrderService`)**: Kiểm tra lại trước khi thêm giỏ / tạo đơn.

---

## 6. Thiết kế Frontend Web (`Next.js`)

1. **Menu điều hướng** (`Sidebar.tsx`): Thêm mục **Ẩn/Hiện sản phẩm** (`/products/visibility-rules`) cho `ROLE_ADMIN`, `ROLE_COMPANY`.
2. **Trang quản lý Quy tắc Ẩn/Hiện** (`/products/visibility-rules`):
   - Bảng danh sách Rule, bật/tắt nhanh, lọc theo `SHOW`/`HIDE` & hiệu lực.
   - Form Tạo/Sửa Rule: chọn Hành động (`SHOW`/`HIDE`), Thời gian hiệu lực, Phạm vi Sản phẩm / Cây Danh mục (Ngọn - Nhánh - Gốc), Đối tượng chỉ định (Đại lý, Khách hàng) & Bộ lọc 5 điều kiện (Khu vực KD, Tỉnh trước/sau sáp nhập, Bán sỉ/Bán lẻ, Cấp bậc).
   - **Công cụ Mô phỏng (Rule Simulator)**: chọn Đại lý/Khách hàng + Sản phẩm → xem kết quả `HIỆN`/`ẨN` cùng bảng phân tích thứ tự ưu tiên.

---

## 7. Lộ trình triển khai & Kiểm thử

- **Phase 1 (DB & Core Engine)**: Migration SQL, Entities, Repositories, `ProductVisibilityContextResolver`, `ProductVisibilityService` + Unit tests (`ProductVisibilityServiceTest`).
- **Phase 2 (Admin API & Integration)**: `ProductVisibilityController` (CRUD + Simulate), tích hợp vào `ProductService`, `AttributeService`, `OrderService`.
- **Phase 3 (Frontend UI)**: `visibilityApi.ts`, `/products/visibility-rules`, cập nhật `Sidebar.tsx`, kiểm tra `npx tsc --noEmit`.

