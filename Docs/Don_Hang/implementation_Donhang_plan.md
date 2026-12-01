# Kế Hoạch Phát Triển Module Đơn Hàng (Order Module)

Phân tích flow diagram kết hợp với codebase hiện tại để xây dựng kế hoạch phát triển toàn diện cho module đơn hàng. Flow diagram mô tả toàn bộ vòng đời đơn hàng từ lúc tạo đến khi hoàn thành/hủy, bao gồm nhiều nhánh nghiệp vụ phức tạp.

---

## Phân Tích Flow Diagram & Logic Nghiệp Vụ

Dựa trên phân tích và phản hồi từ bạn:
1. **Khách sỉ (`WHOLESALE`)**: Cho phép chọn người mua (Customer) thuộc quản lý của Đại lý hoặc tạo mới người mua cho đơn hàng.
2. **Khách lẻ (`RETAIL`)**: Không chọn người mua; người mua chính là bản thân Khách lẻ/Đại lý đó.

### Luồng 1: Tạo Đơn Hàng (Order Creation Flow)
```mermaid
flowchart TD
    A["Bắt đầu tạo đơn"] --> B{"Phân loại người tạo"}
    B -->|"NVKD/Admin"| C["Chọn Khách hàng / Đại lý (Agency)"]
    B -->|"Đại lý đăng nhập"| D["Tự động gán Agency"]
    C --> E{"Loại Khách hàng / Đại lý?"}
    D --> E
    E -->|"Khách sỉ (WHOLESALE)"| F["Bước: Chọn Người mua (Customer)"]
    E -->|"Khách lẻ (RETAIL)"| G["Tự động gán Người mua = Chính Agency"]
    F --> H{"Người mua mới?"}
    H -->|Có| I["Tạo người mua mới"]
    H -->|Không| J["Chọn từ danh sách người mua"]
    I --> K["Chọn sản phẩm"]
    J --> K
    G --> K
    K --> L["Áp dụng bảng giá"]
    L --> M["Áp dụng CSBH"]
    M --> N["Kiểm tra quà tặng bậc thang"]
    N --> O["Tính tổng tiền"]
    O --> P{"Kiểm tra HMTD"}
    P -->|Đủ| Q["Trạng thái: PENDING"]
    P -->|Không đủ| R["Trạng thái: PENDING_PAYMENT"]
```

### Luồng 2: Xử Lý Đơn Hàng (Order Processing Flow)
```mermaid
flowchart TD
    A["PENDING"] --> B{"Duyệt đơn?"}
    B -->|Xác nhận| C{"Kiểm tra trạng thái KH"}
    C -->|ACTIVE| D["PROCESSING"]
    C -->|Không ACTIVE| E["Báo lỗi"]
    D --> F{"Giao hàng?"}
    F -->|Chuyển giao| G["SHIPPING"]
    G -->|Giao thành công| H["COMPLETED"]
    F -->|Hủy| I["CANCELLED"]
    G -->|Khách trả hàng| J["RETURNED"]
    B -->|Hủy| I
    H --> K["Cập nhật công nợ"]
    H --> L["Tích điểm loyalty"]
    J --> M["Hoàn kho & Cập nhật nợ"]
```

### Luồng 3: Thanh Toán & Tín Dụng (Payment & Credit Flow)
```mermaid
flowchart TD
    A["PENDING_PAYMENT"] --> B{"Xác nhận TT?"}
    B -->|Có| C{"Đủ HMTD?"}
    C -->|Đủ| D["Tạo công nợ & chuyển PENDING"]
    C -->|Không đủ| E["Báo lỗi HMTD"]
    B -->|Hết hạn 60p| F["Tự động hủy"]
    F --> G["Hoàn kho"]
```

### Luồng 4: Đối Soát & Giao Dịch (Transaction & Reconciliation Flow)
```mermaid
flowchart TD
    A["Đơn hàng tạo xong"] --> B["Tạo Transaction"]
    B --> C["Tính phí sàn (platformFee)"]
    C --> D["Tính hoa hồng đại lý"]
    D --> E["Tính thu nhập ròng"]
    E --> F["Ghi nhận giao dịch"]
```

---

## Hiện Trạng Codebase

### ✅ Đã có (Implemented)

| Thành phần | File | Mô tả |
|---|---|---|
| **Entity** | [Order.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/entity/Order.java) | Entity đầy đủ các trường: customer, agency, totalAmount, status, orderType, credit, invoice... |
| **Entity** | [OrderItem.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/entity/OrderItem.java) | Sản phẩm trong đơn, có price, adjustedPrice, priceListId |
| **Entity** | [Transaction.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/entity/Transaction.java) | Giao dịch đối soát: platformFee, agencyCommission, agencyNetIncome |
| **Entity** | [PromotionUsage.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/entity/PromotionUsage.java) | Tracking sử dụng promotion |
| **Agency Type** | [AgencyType.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/agency/entity/AgencyType.java) | Phân loại `WHOLESALE` (Khách sỉ) và `RETAIL` (Khách lẻ) |
| **Service** | [OrderService.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java) | Xử lý 3 kênh tạo đơn, tích hợp credit, promotion, loyalty, commission |
| **Controller** | [OrderController.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/controller/OrderController.java) | REST API: CRUD, update status, confirm payment |
| **Frontend** | [orders/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/page.tsx) | Danh sách đơn hàng, lọc, phân trang |
| **Frontend** | [orders/create/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/create/page.tsx) | Đã có logic tự động chuyển bước dựa vào `agency.type === 'WHOLESALE'` |
| **Frontend** | [orders/[id]/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/%5Bid%5D/page.tsx) | Chi tiết đơn hàng |
| **Mobile** | [OrderDetailScreen.tsx](file:///d:/Java%20lean/TMDT/mobile/src/screens/orders/OrderDetailScreen.tsx) | App mobile xem chi tiết đơn |

---

## Đề Xuất Phát Triển Chi Tiết

### Phase 1: Hoàn Thiện Backend Logic (Ưu tiên cao)

#### 1.1 Refactor OrderService – Chuẩn hóa Phân Loại Khách Sỉ/Lẻ & Loại bỏ Code Duplication

> [!IMPORTANT]
> Cập nhật backend validation: Khi chọn Agency loại `WHOLESALE`, yêu cầu thông tin `customerId` hoặc `newCustomerInfo`. Nếu Agency loại `RETAIL`, nếu không truyền `customerId`, hệ thống tự lấy thông tin Customer mặc định hoặc gán receiver là chính Agency.

##### [MODIFY] [OrderService.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java)
- Rút gọn 3 hàm `createOrder`, `createOrderByEmployee`, `createOrderByAgency` về một hàm nòng cốt `buildOrder(OrderBuildContext ctx)`.
- Bổ sung logic kiểm tra `agency.getType()`:
  - Nếu `AgencyType.WHOLESALE`: Yêu cầu `customerId` hoặc `newCustomerInfo`.
  - Nếu `AgencyType.RETAIL`: Nếu không có `customerId`, tự chọn/gán Khách hàng lẻ mặc định của Agency đó.

##### [NEW] OrderBuildContext.java
- DTO encapsulated thông tin ngữ cảnh tạo đơn: `agency`, `creator`, `customerId`, `orderRequest`, `orderSource`.

---

#### 1.2 Bổ sung Order Status Machine (State Machine)

**Status Flow chuẩn theo diagram:**
```
NEW / PENDING ──► PROCESSING ──► SHIPPING ──► COMPLETED
      │                │            │             │
      ▼                ▼            ▼             ▼
  CANCELLED        CANCELLED    CANCELLED      RETURNED
```

##### [NEW] OrderStatus.java (Enum)
```java
public enum OrderStatus {
    PENDING, PENDING_PAYMENT, PROCESSING, SHIPPING, COMPLETED, CANCELLED, RETURNED;
    
    public boolean canTransitionTo(OrderStatus target) { ... }
}
```

##### [NEW] OrderStatusMachine.java
- Validate mọi chuyển trạng thái hợp lệ.
- Tự động kích hoạt side-effects (Hoàn kho khi CANCELLED/RETURNED, Cập nhật công nợ & loyalty khi COMPLETED).

---

#### 1.3 Bổ sung Trạng thái SHIPPING & RETURNED

##### [MODIFY] [OrderController.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/controller/OrderController.java)
- Thêm API: `PUT /{id}/shipping` – Chuyển đơn sang trạng thái Đang giao hàng.
- Thêm API: `PUT /{id}/return` – Xử lý Đơn hàng bị trả (Hoàn kho & giảm công nợ).

##### [MODIFY] [OrderService.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java)
- Cài đặt `shipOrder(Long orderId)` & `returnOrder(Long orderId, String reason)`.

---

#### 1.4 Xử lý Hủy Đơn & Hoàn Kho

> [!WARNING]
> Khi hủy đơn (CANCELLED hoặc PENDING_PAYMENT quá 60p), hệ thống bắt buộc phải **hoàn lại số lượng tồn kho (stockQuantity)** và **giải phóng Hạn mức tín dụng** (nếu đã trừ).

##### [MODIFY] [OrderService.java](file:///d:/Java%20lean/TMDT/backend/src/main/java/com/anhtin/tmdt/backend/modules/order/service/OrderService.java)
- Hoàn kho cho toàn bộ `OrderItem` trong đơn.
- Hoàn điểm tích lũy & Hạn mức tín dụng (Credit) nếu đã dùng.
- Thêm thuộc tính `cancelReason` và `cancelledAt` vào Order.

---

### Phase 2: Bổ Sung Tính Năng Nghiệp Vụ

#### 2.1 Hệ thống Sửa/Cập nhật Đơn Hàng (Pending Order Edit)
- Cho phép chỉnh sửa đơn hàng (thêm/bớt sản phẩm, địa chỉ giao hàng, phương thức thanh toán) khi đơn ở trạng thái `PENDING`.
- Tự động tính toán lại giá resolved và hạn mức tín dụng.

#### 2.2 Lịch sử Trạng Thái Đơn Hàng (Order Audit Trail)
- Lưu lịch sử đổi trạng thái đơn: Ai đổi, từ trạng thái nào sang trạng thái nào, lúc mấy giờ, kèm ghi chú lý do.

#### 2.3 Ghi chú nội bộ / Note trên Đơn hàng
- Cho phép NVKD và Admin thêm ghi chú trao đổi trên đơn hàng.

---

### Phase 3: Cải Thiện Giao Diện Web Frontend

#### 3.1 Tối Ưu UX Luồng Tạo Đơn theo Loại Khách Hàng

##### [MODIFY] [orders/create/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/create/page.tsx)
- Khi chọn Khách hàng/Đại lý:
  - Nếu là **Khách sỉ (`WHOLESALE`)**: Hiển thị Bước 2 "Chọn / Tạo Người mua".
  - Nếu là **Khách lẻ (`RETAIL`)**: Tự động nhảy qua Bước 3 "Chọn Sản phẩm", hiển thị thông báo nhẹ: *"Khách lẻ: Đơn hàng sẽ được tạo trực tiếp cho khách hàng này"*.
- Tích hợp tìm kiếm phân trang mượt mà cho Khách hàng & Sản phẩm.

#### 3.2 Nâng Cấp Trang Chi Tiết & Danh Sách Đơn Hàng

##### [MODIFY] [orders/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/page.tsx)
- Bổ sung bộ lọc theo `SHIPPING`, `RETURNED`, lọc khoảng ngày, xuất file Excel.

##### [MODIFY] [orders/[id]/page.tsx](file:///d:/Java%20lean/TMDT/frontend/src/app/orders/%5Bid%5D/page.tsx)
- Thêm visual **Timeline hành trình đơn hàng** (Pending ➔ Processing ➔ Shipping ➔ Completed).
- Thêm nút hành động: Giao hàng (`SHIPPING`), Trả hàng (`RETURNED`), Hủy đơn (kèm modal lý do).

---

### Phase 4: Màn Hình Mobile App (React Native)

#### 4.1 Màn hình Danh sách Đơn hàng (Mobile)
- [NEW] `mobile/src/screens/orders/OrderListScreen.tsx`: Danh sách đơn, bộ lọc tab trạng thái, tìm kiếm.

#### 4.2 Màn hình Tạo Đơn hàng (Mobile)
- [NEW] `mobile/src/screens/orders/CreateOrderScreen.tsx`: Luồng tạo đơn tối ưu cho mobile, tự động phân nhánh Sỉ/Lẻ.

---

## Verification Plan

### Automated Tests
- Integration tests kiểm tra việc tạo đơn cho Khách sỉ (có Customer) và Khách lẻ (không chọn Customer).
- Test State Machine: Đảm bảo chuyển trạng thái hợp lệ và chặn chuyển đổi sai (VD: COMPLETED ➔ PENDING).
- Test Hoàn kho khi Hủy đơn (`CANCELLED`) & Trả hàng (`RETURNED`).

### Manual Verification
1. **Tạo đơn Khách sỉ (`WHOLESALE`)**: Chọn Agency Sỉ ➔ Chọn Người mua ➔ Thêm Sản phẩm ➔ Đặt đơn thành công.
2. **Tạo đơn Khách lẻ (`RETAIL`)**: Chọn Agency Lẻ ➔ Hệ thống bỏ qua bước Chọn Người mua ➔ Thêm Sản phẩm ➔ Đặt đơn thành công.
3. **Chuyển trạng thái**: Test nút Duyệt đơn (PENDING ➔ PROCESSING) ➔ Giao hàng (SHIPPING) ➔ Hoàn thành (COMPLETED).
4. **Hủy & Trả hàng**: Test hủy đơn và trả hàng, kiểm tra lại số lượng tồn kho sản phẩm xem đã được cộng lại chính xác chưa.
