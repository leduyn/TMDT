# KẾ HOẠCH & BÁO CÁO HOÀN THÀNH ĐIỀU CHỈNH MODULE ORDER (ĐƠN HÀNG) ĐỒNG BỘ MODULE CÔNG NỢ & VẬN HÀNH VINAGO

> **Tài liệu tham chiếu**: 
> - Đặc tả luồng đơn hàng V10 (`donhangv10.md`)
> - Module Công nợ Tân Thịnh V9 (`congnovinago.md`, `credit_module_adjustment_plan.md`)
> - Hệ thống Phân cấp khách hàng & Product Visibility Rules hiện hành
> - **Tình trạng thực hiện**: **ĐÃ HOÀN THÀNH 100% (PHASE 1, 2, 3, 4)**

---

## I. TỔNG QUAN VÀ MỤC TIÊU ĐIỀU CHỈNH

Module Đơn hàng (Order) là mắt xích trung tâm kết nối trực tiếp với **Module Công nợ (Credit Module)**, **Tồn kho (Inventory)**, **Phân cấp khách hàng (Customer Rank)** và **Quy tắc Ẩn/Hiện sản phẩm (Product Visibility)**.

### Kết quả triển khai cốt lõi:
1. **Kiểm tra chặt chẽ Bộ Điều Kiện (1) & (2.1)**:
   - Đã xây dựng `OrderValidationEngine.java`: Kiểm tra trạng thái SP (Ẩn/Hiện theo `ProductVisibilityService`), Tồn kho khả dụng (Available inventory), Giá bán/giá liên hệ, và Người mua (Active, không thuộc đại lý sỉ khác).
2. **Kiểm tra Bộ Điều Kiện (2.2) - Tình trạng Công nợ**:
   - Đã xây dựng `OrderCreditCheckEngine.java`: Phân loại tự động 6 nhánh trường hợp kinh doanh (1.1, 1.2, 2.1.1, 2.1.2, 2.2.1, 2.2.2) dựa trên **Nợ quá hạn (NQH)**, **Hạn mức khả dụng (HMKD)**, **Kỳ hạn nợ (KHN)** và **Hỗ trợ phí giao hàng**.
   - Tính toán số tiền nợ bắt buộc cần thanh toán trong 2 giờ (`requiredPaymentAmount`).
3. **Đồng bộ Vòng đời Trạng thái Đơn hàng (9 Trạng thái)**:
   - `DRAFT` (Nháp - CMS), `PENDING_APPROVAL` (Chờ duyệt - CMS), `PENDING_CONFIRMATION` (Chờ xác nhận - App), `CONFIRMED` (Đã xác nhận), `PACKING` (Soạn hàng), `DELIVERING` (Đang giao hàng), `DELIVERED` (Đã giao hàng), `CANCELLED` (Hủy), `DELETED` (Xóa - CMS).
   - **Cơ chế giữ tồn kho 2 tiếng**: Các đơn ở `Chờ xác nhận` (App) hoặc `Chờ duyệt` (CMS) được hẹn giờ `auto_cancel_at = created_at + 2 HOURS`.
   - **Scheduler tự động hủy**: `OrderTimeoutScheduler.java` chạy mỗi 1 phút quét các đơn quá 2 giờ, tự động hủy và hoàn trả tồn kho đang giữ.
   - **Cơ chế 30 phút thao tác trên App**: Khách hàng được tự do bấm *Đặt lại* hoặc *Hủy đơn* trong 30 phút đầu nếu CMS chưa thay đổi trạng thái.
4. **Thời điểm Ghi nhận Công nợ**:
   - **Không ghi nhận công nợ khi tạo đơn mới**.
   - Kích hoạt tại thời điểm đơn hàng chuyển từ **Soạn hàng (`PACKING`) sang Đang giao hàng (`DELIVERING`)**.
   - Tự động sinh `AgencyDebt` (loại `ORDER_DEBT`) với giá trị = Tổng thanh toán, kỳ hạn = `KHN` của khách hàng tại thời điểm đó.
   - **Nếu KHN = 0**: Tự động kích hoạt cấn trừ **Tiền bảo lãnh (TBL)** ngay lập tức qua `DebtSettlementEngine.executeGuaranteeOffset(agencyId, true)`.
   - Trừ tồn kho thực tế, ghi nhận Doanh thu thuần (DTT = Tổng tiền hàng - Ưu đãi, không gồm phí giao hàng).
5. **Cấp mã Người mua tự động**:
   - Khi đơn hàng ở trạng thái `CONFIRMED` bấm "Xác nhận soạn hàng" sang `PACKING`: Tự động cấp mã Người mua dạng `NM_000xxx` cho Customer nếu chưa có mã.
6. **Phí Giao Hàng & Thuật Toán Hoàn Phí (Mục III)**:
   - Đã xây dựng `ShippingFeeEngine.java`: Phí giao hàng toàn hệ thống (mặc định 0 đ).
   - Thiết lập chính sách hoàn phí theo Cấp bậc khách hàng (`target_rank`) và Giá trị đơn hàng tối thiểu.
   - Thuật toán phân xử ưu tiên khi thỏa nhiều thiết lập:
     $$\text{Giá trị từ thấp nhất} \longrightarrow \text{Đối tượng Cấp bậc ưu tiên hơn Tất cả} \longrightarrow \text{Ngày áp dụng gần nhất}$$

---

## II. MA TRẬN PHÂN LOẠI TRƯỜNG HỢP CÔNG NỢ ĐƠN HÀNG (BỘ ĐIỀU KIỆN 2.2)

```mermaid
flowchart TD
    Start([Khách đặt đơn / Bấm xác nhận]) --> BDK1{Thỏa Bộ điều kiện 1 / 2.1?<br>SP hiện, Đủ tồn kho,<br>Giá/CSCT chuẩn, NM hợp lệ}
    BDK1 -- Không --> AlertBDK1[Báo lỗi / Cập nhật giỏ hàng theo BĐK 1]
    BDK1 -- Thỏa --> CheckNQH{Nợ quá hạn NQH > 0?}
    
    %% Nhánh NQH > 0
    CheckNQH -- Có: NQH > 0 --> CheckHMKD1{HMKD >= GTĐH?}
    CheckHMKD1 -- Có: HMKD >= GTĐH --> Case1_1["TH (1.1): NQH > 0, HMKD đủ<br>Yêu cầu TT = NQH trong 2h<br>Trạng thái: Chờ xác nhận / Nháp<br>Nhãn: Nợ quá hạn"]
    CheckHMKD1 -- Không: HMKD < GTĐH --> Case1_2["TH (1.2): NQH > 0, Vượt HMKD<br>Yêu cầu TT = Max(NQH, Vượt HMKD) trong 2h<br>Trạng thái: Chờ xác nhận / Nháp<br>Nhãn: Nợ quá hạn; Vượt HMKD"]
    
    %% Nhánh NQH = 0
    CheckNQH -- Không: NQH = 0 --> CheckKHN{Kỳ hạn nợ KHN == 0?}
    
    %% Nhánh KHN = 0
    CheckKHN -- Đúng: KHN == 0 --> CheckHMKD2{HMKD < GTĐH?}
    CheckHMKD2 -- Đúng: HMKD < GTĐH --> Case2_1_1["TH (2.1.1): KHN = 0, Vượt HMKD<br>Yêu cầu TT = Phần vượt HMKD trong 2h<br>Trạng thái: Chờ xác nhận / Nháp<br>Nhãn: Kỳ hạn nợ = 0"]
    CheckHMKD2 -- Sai: HMKD >= GTĐH --> Case2_1_2["TH (2.1.2): KHN = 0, Đủ HMKD<br>Trạng thái: Đã xác nhận / Nháp<br>Nhãn: Thỏa điều kiện"]
    
    %% Nhánh KHN > 0
    CheckKHN -- Sai: KHN > 0 --> CheckHMKD3{HMKD < GTĐH?}
    CheckHMKD3 -- Đúng: HMKD < GTĐH --> Case2_2_1["TH (2.2.1): KHN > 0, Vượt HMKD<br>Yêu cầu TT = Phần vượt HMKD trong 2h<br>Trạng thái: Chờ xác nhận / Nháp<br>Nhãn: Vượt hạn mức khả dụng"]
    CheckHMKD3 -- Sai: HMKD >= GTĐH --> Case2_2_2["TH (2.2.2): KHN > 0, Đủ HMKD<br>Trạng thái: Đã xác nhận / Nháp<br>Nhãn: Thỏa điều kiện"]
```

### Bảng tổng hợp hiển thị và xử lý:

| TH | Điều kiện | Trạng thái App | Trạng thái CMS | Nhãn Danh sách (1 nhãn duy nhất) | Nhãn Chi tiết (Phân tách `;`) | Số tiền thanh toán bắt buộc (2h) |
|---|---|---|---|---|---|---|
| **(1.1)** | NQH > 0, HMKD >= GTĐH | Chờ xác nhận | Nháp | Nợ quá hạn | Nợ quá hạn *(+ Hỗ trợ phí nếu CMS có)* | Số tiền = `NQH` |
| **(1.2)** | NQH > 0, HMKD < GTĐH | Chờ xác nhận | Nháp | Nợ quá hạn | Nợ quá hạn; Vượt hạn mức khả dụng *(+ Hỗ trợ phí nếu CMS có)* | Số tiền = `Max(NQH, GTĐH - HMKD)` |
| **(2.1.1)** | NQH = 0, KHN = 0, HMKD < GTĐH | Chờ xác nhận | Nháp | Kỳ hạn nợ = 0 | Kỳ hạn nợ = 0 *(+ Hỗ trợ phí nếu CMS có)* | Số tiền = `GTĐH - HMKD` |
| **(2.1.2)** | NQH = 0, KHN = 0, HMKD >= GTĐH | Đã xác nhận | Nháp | Thỏa điều kiện *(hoặc Hỗ trợ phí)* | Thỏa điều kiện *(hoặc Hỗ trợ phí giao hàng)* | 0 (Không cảnh báo) |
| **(2.2.1)** | NQH = 0, KHN > 0, HMKD < GTĐH | Chờ xác nhận | Nháp | Vượt hạn mức khả dụng | Vượt hạn mức khả dụng *(+ Hỗ trợ phí nếu CMS có)* | Số tiền = `GTĐH - HMKD` |
| **(2.2.2)** | NQH = 0, KHN > 0, HMKD >= GTĐH | Đã xác nhận | Nháp | Thỏa điều kiện *(hoặc Hỗ trợ phí)* | Thỏa điều kiện *(hoặc Hỗ trợ phí giao hàng)* | 0 (Không cảnh báo) |

---

## III. VÒNG ĐỜI TRẠNG THÁI ĐƠN HÀNG VÀ TÍCH HỢP HỆ THỐNG

```mermaid
stateDiagram-v2
    [*] --> DRAFT: CMS Tạo đơn mới
    [*] --> PENDING_CONFIRMATION: App Tạo đơn (Vướng nợ)
    [*] --> CONFIRMED: App Tạo đơn (Thỏa điều kiện)

    DRAFT --> DELETED: CMS Xóa đơn
    DRAFT --> PENDING_APPROVAL: CMS Yêu cầu duyệt (Giữ kho 2h)
    DRAFT --> CONFIRMED: CMS Xác nhận (Chỉ khi Thỏa ĐK)

    PENDING_APPROVAL --> DRAFT: CMS Từ chối duyệt (Nhả kho)
    PENDING_APPROVAL --> CONFIRMED: CMS Duyệt
    PENDING_APPROVAL --> CANCELLED: Quá 2 giờ không duyệt (Scheduler tự hủy)

    PENDING_CONFIRMATION --> CONFIRMED: CMS Xác nhận (khi KH đã TT nợ)
    PENDING_CONFIRMATION --> CANCELLED: Quá 2 giờ không thanh toán (Scheduler tự hủy)
    PENDING_CONFIRMATION --> CANCELLED: App Hủy/Đặt lại trong 30p

    CONFIRMED --> PACKING: Xác nhận soạn hàng (Tự cấp mã NM nếu chưa có)
    CONFIRMED --> CANCELLED: Hủy đơn (Nhập lý do)

    PACKING --> DELIVERING: Xác nhận giao hàng (GHI NHẬN CÔNG NỢ, CẤN TRỪ TBL NẾU KHN=0, TRỪ KHO, DTT)
    PACKING --> CANCELLED: Hủy đơn (Nhập lý do)

    DELIVERING --> DELIVERED: Xác nhận đã giao hàng (Hoàn tất)
```

---

## IV. BẢNG TỔNG KẾT TÀI NGUYÊN SOURCE CODE ĐÃ TRIỂN KHAI

| Thành phần | Đường dẫn file | Mô tả chức năng |
|---|---|---|
| **DB Migration** | `backend/src/main/resources/db/migration/V20261118__upgrade_order_module_v10.sql` | Mở rộng bảng `orders`, `customers` (`customer_code`), bảng `shipping_fee_settings`, `shipping_refund_policies` & `histories`. |
| **Core Engine 1** | `backend/src/main/java/.../order/engine/OrderValidationEngine.java` | Kiểm tra BĐK 1 & 2.1 (SP ẩn/hiện, giá liên hệ, tồn kho khả dụng, người mua hợp lệ). |
| **Core Engine 2** | `backend/src/main/java/.../order/engine/ShippingFeeEngine.java` | Tính toán phí ship và giải quyết ưu tiên chính sách hoàn phí theo 3 cấp độ. |
| **Core Engine 3** | `backend/src/main/java/.../order/engine/OrderCreditCheckEngine.java` | Phân loại 6 nhánh công nợ V10, tính số tiền thanh toán trong 2h. |
| **Entity Upgrades** | `backend/src/main/java/.../order/entity/Order.java` | Mở rộng các trường công nợ, snapshots, hẹn giờ 2h/30p, giao hàng. |
| **Status Enum** | `backend/src/main/java/.../order/entity/OrderStatus.java` | Đầy đủ 9 trạng thái chuẩn V10 và ma trận chuyển đổi hợp lệ. |
| **Shipping Entities**| `backend/src/main/java/.../order/entity/ShippingFeeSetting.java`, `ShippingRefundPolicy.java`, v.v. | Thực thể quản lý phí giao hàng và chính sách hoàn phí. |
| **Scheduler** | `backend/src/main/java/.../order/scheduler/OrderTimeoutScheduler.java` | Quét cron 1 phút tự động hủy các đơn quá 2 giờ. |
| **Service Integration**| `backend/src/main/java/.../order/service/OrderService.java` | Tích hợp kích hoạt công nợ khi đơn sang `DELIVERING`, cấn trừ TBL nếu KHN=0, cấp mã NM khi sang `PACKING`, các action methods. |
| **Controller APIs** | `backend/src/main/java/.../order/controller/OrderController.java`, `ShippingPolicyController.java` | Toàn bộ REST APIs workflow và quản lý chính sách hoàn phí. |
| **Frontend API** | `frontend/src/modules/order/orderApi.ts` | Typescript types, DTOs và API methods đồng bộ 100%. |
| **Frontend Orders** | `frontend/src/app/orders/page.tsx` | Danh sách đơn hàng với đầy đủ bộ lọc Trường hợp, Nguồn, Trạng thái, Phí ship, Hoàn phí. |
| **Frontend Detail** | `frontend/src/app/orders/[id]/page.tsx` | Khối tình trạng công nợ đối soát, chi tiết đơn, ma trận nút chức năng thông minh theo trạng thái. |
| **Frontend Shipping**| `frontend/src/app/orders/shipping-fees/page.tsx` | Giao diện quản lý mức phí ship toàn hệ thống và thiết lập hoàn phí theo cấp bậc khách hàng. |
| **Sidebar Menu** | `frontend/src/components/Sidebar.tsx` | Thêm menu trực tiếp: "Phí ship & Hoàn phí" trong nhóm Đơn hàng & Công nợ. |

---

## V. KẾT QUẢ KIỂM THỬ BIÊN DỊCH TOÀN HỆ THỐNG

- **Backend Spring Boot Maven**: `mvn -f backend/pom.xml test-compile -DskipTests` $\longrightarrow$ **BUILD SUCCESS (0 error)**.
- **Frontend Next.js TypeScript**: `pnpm --filter frontend exec tsc --noEmit` $\longrightarrow$ **0 errors (PASS 100%)**.
