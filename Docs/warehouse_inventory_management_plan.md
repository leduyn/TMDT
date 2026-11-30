# Kế hoạch phát triển tính năng Quản lý Kho hàng Chuẩn (WMS & Inventory)

## 1. Hiện trạng & Vấn đề cần nâng cấp
Qua kiểm tra codebase hiện tại:
- Tồn kho hiện chỉ là một cột số nguyên đơn lẻ `stockQuantity` trên entity [`Product.java`](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/product/entity/Product.java#L32-L33).
- Chưa có khái niệm nhiều kho (`Warehouse`), chưa có Phiếu nhập kho, Phiếu xuất kho, và chưa có Sổ cái / Thẻ kho (`Stock Ledger`) nên **không thể truy vết lịch sử biến động** hay tính **Tồn đầu kỳ / Nhập-Xuất-Tồn trong kỳ**.
- Trong [`OrderService.java`](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java#L221-L246), `buildOrder(...)` đang **trừ trực tiếp `product.stockQuantity` ngay lúc tạo đơn** (khi đơn mới ở trạng thái `PENDING` hoặc `PENDING_PAYMENT`), dẫn đến:
  - Tồn kho thực tế trên sổ sách bị sai lệch so với hàng thật đang nằm trong kho vật lý.
  - Không tách bạch được **Hàng còn thực tế**, **Hàng vướng đơn chờ xác nhận**, **Hàng đang giao**, và **Hàng khả dụng để nhận đơn mới**.

---

## 2. Chuẩn hóa Nghiệp vụ & Công thức Tồn kho

### 2.1. Ánh xạ Trạng thái Đơn hàng ([`OrderStatus.java`](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/entity/OrderStatus.java))
| Nhóm chỉ số | Trạng thái đơn hàng | Ý nghĩa nghiệp vụ |
|---|---|---|
| **Chờ xác nhận** *(pendingConfirmQty)* | `NEW`, `PENDING`, `PENDING_PAYMENT`, `PROCESSING` *(chưa duyệt xuất kho)* | Đơn mới / chờ thanh toán / chờ duyệt xác nhận giao hàng, đang giữ chỗ tồn kho. |
| **Chờ giao** *(awaitingDeliveryQty)* | `SHIPPING` *(đã xuất đi giao hoặc đang giao chưa chốt hoàn tất)* | Đơn hàng đang trên đường giao cho khách, chưa kết thúc thành công. |
| **Hoàn thành** | `COMPLETED` | Đơn đã giao thành công, chốt doanh thu & xuất kho bán hàng. |
| **Hủy / Hoàn trả** | `CANCELLED`, `RETURNED` | Giải phóng lượng giữ chỗ (nếu chưa xuất thực) hoặc nhập lại kho (nếu đã xuất thực). |

### 2.2. Quy tắc kế toán kho (Tránh trừ trùng - Double Counting)
> [!IMPORTANT]
> Cần thống nhất **thời điểm trừ Tồn kho thực tế (`onHandQuantity`)** ngay từ đầu để 4 cột **Tồn kho thực tế**, **Chờ giao**, **Chờ xác nhận**, và **Tồn kho khả dụng** luôn khớp nhau về mặt toán học:

- **Mô hình khuyến nghị (Khớp chính xác 100% công thức `Khả dụng = Thực tế - Chờ giao - Chờ xác nhận`)**:
  1. Khi tạo đơn hàng (`NEW` / `PENDING` / `PENDING_PAYMENT` / `PROCESSING`): Kiểm tra `availableQty >= orderQty`. **Không trừ** `onHandQuantity`, đơn nằm trong cột **Chờ xác nhận**.
  2. Khi đơn chuyển sang `SHIPPING` (đang giao): Chưa trừ khỏi sổ `onHandQuantity` (hoặc ghi nhận đang vận chuyển thuộc sở hữu công ty) → đơn chuyển sang cột **Chờ giao**.
  3. Khi đơn chuyển sang `COMPLETED` *(hoặc khi thủ kho bấm Xác nhận hoàn thành phiếu xuất bán gắn với đơn)*: Tự động sinh & hoàn thành **Phiếu xuất kho bán hàng (`EXPORT` / `SALE_ORDER`)** → lúc này **Tồn kho thực tế** mới giảm, đồng thời ghi nhận vào **Xuất trong kỳ** trên Thẻ kho.
  4. Khi đơn bị `CANCELLED` hoặc `RETURNED`:
     - Nếu đơn **chưa có Phiếu xuất kho hoàn thành**: chỉ đổi trạng thái đơn → tự động giải phóng khỏi **Chờ xác nhận** / **Chờ giao** (không cộng bậy vào tồn thực tế).
     - Nếu đơn **đã xuất kho thực tế** (ví dụ trả hàng sau `COMPLETED`): tự động sinh **Phiếu nhập hoàn trả (`IMPORT` / `CUSTOMER_RETURN`)** để cộng lại `onHandQuantity` và ghi Thẻ kho.

*(Lưu ý: Nếu doanh nghiệp muốn **trừ Tồn kho thực tế ngay khi bàn giao cho ĐVVC ở bước `SHIPPING`**, khi đó `Chờ giao` chỉ mang tính theo dõi hàng đang đi đường và công thức khả dụng sẽ là `Khả dụng = Thực tế - Chờ xác nhận` để không bị trừ trùng 2 lần.)*

### 2.3. Công thức 8 chỉ số Báo cáo Tồn kho (lọc theo Kho & Kỳ `[fromDate, toDate]`)
1. **Tồn đầu kỳ (`openingQty`)**: `SUM(quantity_change)` của tất cả giao dịch trong `inventory_transactions` có `created_at < fromDate`.
2. **Nhập trong kỳ (`inPeriodQty`)**: `SUM(quantity_change)` với `quantity_change > 0` trong `[fromDate, toDate]`.
3. **Xuất trong kỳ (`outPeriodQty`)**: `SUM(ABS(quantity_change))` với `quantity_change < 0` trong `[fromDate, toDate]`.
4. **Tồn trong kỳ (`periodClosingQty` & `periodNetQty`)**:
   - Số dư cuối kỳ lọc: `Tồn đầu kỳ + Nhập trong kỳ - Xuất trong kỳ`.
   - Biến động thuần trong kỳ: `Nhập trong kỳ - Xuất trong kỳ`.
5. **Tồn kho thực tế (`actualQty`)**: `warehouse_stocks.on_hand_quantity` (tồn thực tế tại thời điểm hiện tại trên toàn kho hoặc kho đang chọn).
6. **Chờ giao (`awaitingDeliveryQty`)**: Tổng số lượng sản phẩm thuộc các đơn trạng thái `SHIPPING` (chưa có phiếu xuất hoàn thành).
7. **Chờ xác nhận (`pendingConfirmQty`)**: Tổng số lượng sản phẩm thuộc các đơn trạng thái `NEW`, `PENDING`, `PENDING_PAYMENT`, `PROCESSING` (chưa xuất kho hoàn thành).
8. **Tồn kho khả dụng (`availableQty`)**: `Tồn kho thực tế - Chờ giao - Chờ xác nhận`. Đồng thời đồng bộ giá trị này về `products.stock_quantity` để app/web hiển thị chính xác số lượng có thể đặt mua.

---

## 3. Thiết kế Cơ sở dữ liệu & Backend (`modules/inventory`)

### 3.1. Database Schema (`V20261114__create_warehouse_inventory.sql`)
1. **`warehouses`** — Danh mục kho hàng:
   - `id`, `code` (unique, VD: `KHO-TONG`), `name`, `address`, `province_name`, `manager_name`, `phone`, `is_default` (boolean), `active` (boolean), `note`, `created_at`, `updated_at`.
2. **`warehouse_stocks`** — Tồn kho thực tế tức thời theo từng cặp `(warehouse_id, product_id)`:
   - `id`, `warehouse_id` (FK), `product_id` (FK), `on_hand_quantity` (`INTEGER NOT NULL DEFAULT 0`), `min_stock_threshold` (`INTEGER DEFAULT 0`), `updated_at`.
   - Ràng buộc `UNIQUE (warehouse_id, product_id)`.
   - Khóa bi quan (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) khi duyệt phiếu Nhập/Xuất để chống race condition khi nhiều nhân viên/đơn hàng xử lý đồng thời.
3. **`inventory_documents`** — Chứng từ Phiếu Nhập / Xuất / Điều chuyển / Kiểm kê:
   - `id`, `code` (unique: `PNK-YYYYMMDD-xxxx`, `PXK-YYYYMMDD-xxxx`, `PCK-YYYYMMDD-xxxx`),
   - `doc_type`: `IMPORT` | `EXPORT` | `TRANSFER` | `ADJUST`,
   - `reason_type`: `OPENING_BALANCE` | `PURCHASE` | `CUSTOMER_RETURN` | `SALE_ORDER` | `DAMAGED_LOSS` | `INTERNAL_USE` | `TRANSFER` | `STOCK_COUNT`,
   - `warehouse_id` (FK kho thực hiện), `target_warehouse_id` (nullable, dùng cho điều chuyển), `order_id` (nullable FK tới `orders`),
   - `status`: `DRAFT` | `COMPLETED` | `CANCELLED`,
   - `doc_date`, `note`, `created_by_id`, `confirmed_by_id`, `confirmed_at`, `created_at`.
4. **`inventory_document_items`** — Chi tiết sản phẩm trong phiếu:
   - `id`, `document_id` (FK), `product_id` (FK), `quantity` (`> 0`), `unit_cost` (đơn giá nhập/vốn tùy chọn), `before_quantity`, `after_quantity`, `note`.
5. **`inventory_transactions`** — Thẻ kho / Sổ cái bất biến (Immutable Ledger):
   - `id`, `warehouse_id` (FK), `product_id` (FK), `document_id` (FK), `document_code`, `order_id`, `tx_type`, `quantity_change` (`+/-`), `balance_after`, `actor_id`, `note`, `created_at`.
   - Index `(warehouse_id, product_id, created_at DESC)` và `(product_id, created_at)`.
6. **Mở rộng bảng `orders`**:
   - Thêm cột `warehouse_id BIGINT` (nullable; mặc định tự động gán về Kho mặc định `is_default = true` nếu người tạo không chọn).

### 3.2. Khởi tạo & Migration dữ liệu hiện có (Idempotent)
- Khi hệ thống khởi động lần đầu với module mới:
  - Tự động tạo kho mặc định `KHO-TONG` ("Kho Tổng") nếu bảng `warehouses` đang trống.
  - Tự động backfill toàn bộ sản phẩm có `products.stock_quantity > 0` vào `warehouse_stocks` của `KHO-TONG` kèm 1 phiếu `IMPORT` (`OPENING_BALANCE`) & dòng thẻ kho ban đầu, đảm bảo **không mất dữ liệu tồn hiện có** và báo cáo có sẵn **Tồn đầu kỳ**.

### 3.3. Kiến trúc Code Backend (`com.anhtin.tmdt.backend.modules.inventory`)
- **Entities**: `Warehouse`, `WarehouseStock`, `InventoryDocument`, `InventoryDocumentItem`, `InventoryTransaction`, enums `InventoryDocType`, `InventoryReasonType`, `InventoryDocStatus`.
- **Services**:
  - `WarehouseService`: CRUD kho hàng, đặt kho mặc định, thống kê số mã hàng & tổng tồn theo từng kho.
  - `InventoryDocumentService`:
    - Tạo phiếu Nhập / Xuất / Điều chuyển ở trạng thái `DRAFT` hoặc tạo & xác nhận ngay (`confirmImmediately`).
    - `confirmDocument(docId)`: lock dòng `warehouse_stocks`, kiểm tra không cho xuất âm kho (trừ khi cấu hình cho phép), cập nhật `on_hand_quantity`, ghi `inventory_transactions`, đồng bộ `Product.stockQuantity = availableQty`.
    - `cancelDocument(docId)`: chỉ hủy được phiếu `DRAFT`; phiếu đã `COMPLETED` muốn sửa phải lập phiếu đảo/điều chỉnh để giữ nguyên tính minh bạch kiểm toán thẻ kho.
  - `InventoryReportService`:
    - Truy vấn tổng hợp tồn kho 8 cột theo `warehouseId`, `fromDate`, `toDate`, `categoryId`, `search`, `stockAlert` (`LOW_STOCK` / `OUT_OF_STOCK` / `ALL`).
    - API drill-down đơn hàng đang giữ hàng theo `productId`: tách riêng danh sách đơn `Chờ xác nhận` và đơn `Chờ giao`.
    - API Thẻ kho (`getProductLedger`) theo `productId` & `warehouseId`.
    - Xuất Excel (`.xlsx`) bảng tồn kho & lịch sử nhập/xuất.
- **Tích hợp `OrderService`**:
  - Tạo đơn (`buildOrder`): kiểm tra tổng khả dụng (`availableQty`) của sản phẩm (gồm cả sản phẩm quà tặng `matchedTier.getGiftProduct()`), gán `warehouse_id` mặc định nếu chưa chọn.
  - Chuyển `COMPLETED`: gọi `inventoryDocumentService.autoCompleteSaleExportForOrder(order)` (idempotent theo `order_id` để tránh xuất 2 lần).
  - Chuyển `CANCELLED` / `RETURNED`: chỉ gọi `autoImportReturnForOrder(order)` nếu trước đó đơn đã có phiếu xuất hoàn thành.

---

## 4. Thiết kế API Endpoints

| Nhóm | Method & Path | Phân quyền | Chức năng |
|---|---|---|---|
| **Kho hàng** | `GET /api/warehouses` | `ADMIN`, `COMPANY`, `AGENCY` *(chỉ xem tên kho nếu cần)* | Danh sách kho + tổng SKU & tồn kho |
| | `POST / PUT /api/warehouses` | `ADMIN`, `COMPANY` | Tạo / cập nhật kho, đặt kho mặc định |
| | `PATCH /api/warehouses/{id}/status` | `ADMIN`, `COMPANY` | Bật/tắt trạng thái hoạt động của kho |
| **Nhập / Xuất kho** | `GET /api/inventory/documents` | `ADMIN`, `COMPANY` | Lọc phiếu theo loại (`IMPORT`/`EXPORT`/`TRANSFER`), trạng thái, kho, ngày, mã phiếu/đơn |
| | `GET /api/inventory/documents/{id}` | `ADMIN`, `COMPANY` | Chi tiết phiếu + danh sách sản phẩm |
| | `POST /api/inventory/documents` | `ADMIN`, `COMPANY` | Tạo phiếu nhập/xuất (nháp hoặc xác nhận ngay) |
| | `POST /api/inventory/documents/{id}/confirm` | `ADMIN`, `COMPANY` | Duyệt hoàn thành phiếu → cộng/trừ tồn thực tế & ghi thẻ kho |
| | `POST /api/inventory/documents/{id}/cancel` | `ADMIN`, `COMPANY` | Hủy phiếu `DRAFT` |
| **Quản lý tồn kho** | `GET /api/inventory/stock-report` | `ADMIN`, `COMPANY` | Bảng tồn kho chuẩn 8 chỉ số theo `warehouseId`, `fromDate`, `toDate`, phân trang & bộ lọc |
| | `GET /api/inventory/stock-report/export` | `ADMIN`, `COMPANY` | Xuất Excel báo cáo nhập-xuất-tồn & khả dụng |
| | `GET /api/inventory/products/{productId}/ledger` | `ADMIN`, `COMPANY` | Thẻ kho chi tiết biến động của 1 sản phẩm |
| | `GET /api/inventory/products/{productId}/pending-orders` | `ADMIN`, `COMPANY` | Danh sách đơn `Chờ xác nhận` và `Chờ giao` đang giữ tồn sản phẩm này |

---

## 5. Thiết kế Giao diện Frontend (`frontend/src/app`)

### 5.1. Điều hướng Menu ([`Sidebar.tsx`](file:///d:/Java%20lean/TMDT/frontend/src/components/Sidebar.tsx))
Thêm nhóm menu **Quản lý Kho** (`ROLE_COMPANY`, `ROLE_ADMIN`):
- **Quản lý tồn kho** → `/warehouse/inventory`
- **Nhập kho** → `/warehouse/imports`
- **Xuất kho** → `/warehouse/exports`
- **Danh sách kho** → `/warehouse/warehouses`

*(Lưu ý: Vì hệ thống hỗ trợ Dynamic Menu từ API `/api/public/menus/location/PRIMARY_SIDEBAR`, sẽ đồng bộ thêm item vào cả `defaultNavGroups` và seed/hướng dẫn cập nhật tại `/admin/menus`.)*

### 5.2. Chi tiết các màn hình chính
1. **Trang Quản lý tồn kho (`/warehouse/inventory`)**:
   - **Thanh bộ lọc**: Chọn Kho (`Tất cả kho` hoặc từng kho), Khoảng thời gian (`Từ ngày` - `Đến ngày`, mặc định đầu tháng đến hôm nay), Danh mục sản phẩm, Ô tìm kiếm (tên / mã SKU), Lọc cảnh báo (`Tất cả`, `Khả dụng thấp`, `Hết hàng khả dụng`).
   - **Thẻ KPI tổng quan**: Tổng Tồn thực tế, Tổng Nhập trong kỳ, Tổng Xuất trong kỳ, Tổng Chờ giao, Tổng Chờ xác nhận, Tổng Tồn khả dụng.
   - **Bảng Tồn kho chi tiết** với đầy đủ 8 cột:
     - `Sản phẩm` (ảnh, tên, mã SKU)
     - `Tồn đầu kỳ`
     - `Nhập trong kỳ` *(màu xanh lá `+N`)*
     - `Xuất trong kỳ` *(màu cam/đỏ `-N`)*
     - `Tồn trong kỳ` *(Cuối kỳ lọc)*
     - `Tồn kho thực tế`
     - `Chờ giao (Đang giao)` *(badge bấm được)*
     - `Chờ xác nhận` *(badge bấm được)*
     - `Tồn kho khả dụng` *(nổi bật xanh/vàng/đỏ theo ngưỡng cảnh báo)*
   - **Tương tác Drill-down**:
     - Click vào số **Chờ giao** / **Chờ xác nhận** → mở **Drawer/Modal chi tiết đơn hàng** liệt kê mã đơn, khách hàng, trạng thái, ngày đặt, số lượng sản phẩm đang giữ, kèm link nhảy tới `/orders/[id]`.
     - Click vào sản phẩm hoặc nút **Thẻ kho** → mở **Drawer Thẻ kho** xem từng dòng lịch sử nhập/xuất/hoàn trả kèm mã chứng từ.
   - Nút **Xuất Excel** và shortcut nhanh **+ Nhập kho** / **+ Xuất kho**.

2. **Trang Phiếu Nhập kho (`/warehouse/imports`) & Xuất kho (`/warehouse/exports`)**:
   - Danh sách phiếu theo tab trạng thái (`Tất cả`, `Nháp`, `Đã hoàn thành`, `Đã hủy`), tìm kiếm theo mã phiếu / ghi chú / mã đơn hàng.
   - **Modal / Trang Tạo phiếu (`/warehouse/imports/create`, `/warehouse/exports/create`)**:
     - Chọn Kho, Loại/Lý do nhập hoặc xuất, Ngày chứng từ, Ghi chú (nếu xuất theo đơn cho phép chọn đơn hàng chưa xuất kho).
     - Bảng chọn nhiều sản phẩm: tìm kiếm sản phẩm, hiển thị sẵn **Tồn thực tế** & **Khả dụng** hiện tại tại kho đang chọn, nhập số lượng & đơn giá vốn.
     - Hai nút thao tác: **Lưu nháp** hoặc **Lưu & Hoàn thành (Ghi sổ kho)**.
   - Trang xem chi tiết phiếu + nút **Xác nhận nhập/xuất** (nếu còn `DRAFT`), **In phiếu**.

3. **Trang Quản lý Kho hàng (`/warehouse/warehouses`)**:
   - Bảng/Card các kho hàng: Mã kho, Tên kho, Địa chỉ, Người phụ trách, SĐT, Trạng thái hoạt động, Badge `Kho mặc định`, Số SKU & Tổng tồn thực tế.
   - Modal Thêm / Sửa kho, đặt kho mặc định, cấu hình ngưỡng cảnh báo tồn tối thiểu theo kho.

4. **Liên kết trên các trang hiện có**:
   - Trên `/products/[id]`: Bổ sung bảng nhỏ hiển thị **Phân bổ tồn kho theo từng kho** (Thực tế / Chờ xác nhận / Chờ giao / Khả dụng).
   - Trên `/orders/[id]`: Hiển thị kho phụ trách đơn và liên kết tới **Phiếu xuất kho** (`PXK-...`) khi đơn đã xuất bán.

---

## 6. Lộ trình thực thi & Kiểm thử đề xuất

| Giai đoạn | Phạm vi công việc | Kết quả kiểm thử (Verification) |
|---|---|---|
| **Phase 1: Database & Core Entities** | Tạo migration SQL `V20261114__create_warehouse_inventory.sql`, tạo entities/repositories trong `modules/inventory`, thêm `warehouse_id` vào `Order`, logic backfill `KHO-TONG`. | Chạy build backend, kiểm tra tự động tạo bảng & backfill không lỗi khi có sẵn sản phẩm. |
| **Phase 2: Kho hàng & Nhập/Xuất/Thẻ kho** | Viết `WarehouseService`, `InventoryDocumentService` (lưu nháp, duyệt với lock chống âm kho, ghi thẻ kho), `WarehouseController`, `InventoryDocumentController`. | Unit test tạo phiếu nhập -> duyệt tăng tồn -> tạo phiếu xuất vượt tồn báo lỗi -> duyệt xuất hợp lệ giảm tồn & khớp thẻ kho. |
| **Phase 3: Engine Báo cáo 8 chỉ số & Đồng bộ Đơn hàng** | Viết `InventoryReportService` (tính đầu kỳ, nhập/xuất/tồn trong kỳ, thực tế, chờ giao, chờ xác nhận, khả dụng + drill-down đơn hàng + xuất Excel) và cập nhật `OrderService`. | Unit test kiểm chứng công thức qua các trạng thái `PENDING` -> `SHIPPING` -> `COMPLETED` và nhánh `CANCELLED` / `RETURNED` không cộng/trừ trùng. |
| **Phase 4: Frontend Web Admin & Menu** | Thêm `inventoryApi`, xây dựng 4 trang `/warehouse/*`, Drawer Thẻ kho & Drawer Đơn hàng giữ chỗ, cập nhật `Sidebar.tsx`, liên kết `/products/[id]` & `/orders/[id]`. | Kiểm tra `npx tsc --noEmit` đạt 0 lỗi; test luồng E2E trên trình duyệt (tạo kho, nhập kho, tạo đơn, theo dõi chuyển cột `Chờ xác nhận` -> `Chờ giao` -> `Xuất trong kỳ`). |

