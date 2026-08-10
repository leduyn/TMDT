# Kế Hoạch Triển Khai Module Công Nợ (Credit/Debt)

Tài liệu mô tả hiện trạng toàn bộ module **Công nợ / Tín dụng** (Backend package `modules/credit`, Frontend `/credit/*`) đồng thời đưa ra kế hoạch nâng cấp hoàn thiện module. Tài liệu được viết dựa trên việc kiểm tra trực tiếp codebase (backend Spring Boot + frontend Next.js).

---

## 1. Tổng Quan Module

Module công nợ quản lý toàn bộ vòng đời nợ của **Đại lý (Agency)** và **Người mua (Customer)** khi phát sinh qua đơn hàng:

- **Hạn mức tín dụng (credit limit)** cấp cho từng đại lý.
- **Ghi nợ** tự động khi tạo đơn hàng (tiền hàng + phí giao hàng).
- **Thanh toán / thu nợ** (theo từng đơn hoặc trả FIFO tổng).
- **Nợ quá hạn + lãi phạt** hàng ngày.
- **Ví ký quỹ VTC** (nạp / khả dụng / tạm giữ).
- **Hợp đồng đặt cọc** (deposit contract) và các lần nộp tiền.
- **Sổ cái (ledger)** ghi lại mọi biến động.

### 1.1. Khái niệm cốt lõi

| Thuật ngữ | Ý nghĩa |
|---|---|
| `AgentCredit` | Tài khoản tín dụng của 1 đại lý: hạn mức, dư nợ, ví ký quỹ, kỳ hạn nợ |
| `AgencyDebt` | Chi tiết 1 khoản nợ (theo đơn hàng / theo hạng mục) |
| `totalDebt` | Dư nợ của **chính đại lý** (đơn bán cho đại lý) |
| `guaranteeDebt` | Nợ **bảo lãnh** của Người mua (đơn `receiverType=CUSTOMER`) chưa quá hạn |
| `vtcHold` | Nợ bảo lãnh của Người mua **đã quá hạn** (tạm giữ ví ký quỹ) |
| `vtcAvailable` | Ví ký quỹ khả dụng |
| `HMKD` | Hạn mức khả dụng = `creditLimit − (totalDebt + guaranteeDebt) + vtcAvailable` |
| `OverdueDebt` | Khoản nợ quá hạn (gốc + lãi tích lũy) |
| `CreditLedger` | Sổ cái giao dịch của đại lý |

### 1.2. Phân loại nợ theo đối tượng

Dựa trên `Order.receiverType`:

- **Đơn bán cho đại lý** (`receiverType` ≠ `CUSTOMER`): dư nợ cộng vào `totalDebt`.
- **Đơn bán cho Người mua** (`receiverType = CUSTOMER`): dư nợ cộng vào `guaranteeDebt` (chưa quá hạn) hoặc `vtcHold` (quá hạn); đồng thời cập nhật `totalDebt` theo từng khách hàng trên bảng `AgencyCustomerAssignment`.

---

## 2. Hiện Trạng Codebase

### 2.1. Backend — `backend/src/main/java/com/anhtin/tmdt/backend/modules/credit`

| Nhóm | File | Vai trò |
|---|---|---|
| Entity | `entity/AgencyDebt.java` | Chi tiết khoản nợ, enum `DebtType` (ORDER_VALUE, DELIVERY_FEE, INCREASE, DECREASE, PAYMENT, DEPOSIT, REFUND, HOLD, INTEREST) |
| Entity | `entity/AgentCredit.java` | Tài khoản tín dụng đại lý |
| Entity | `entity/CreditLedger.java` | Sổ cái, enum `LedgerType` (DEBT, PAYMENT, INTEREST, HOLD, REFUND) |
| Entity | `entity/OverdueDebt.java` | Nợ quá hạn, enum `OverdueStatus` (ACTIVE, CLOSED) |
| Entity | `entity/DepositContract.java` | Hợp đồng đặt cọc, enum `DepositContractStatus` (ACTIVE, EXPIRED, CANCELLED) |
| Entity | `entity/DepositPayment.java` | Lần nộp tiền đặt cọc |
| Repository | `repository/AgencyDebtRepository.java` | Truy vấn nợ theo đại lý / đơn / khoảng thời gian |
| Repository | `repository/AgentCreditRepository.java` | Atomic `consumeAgencyCredit` / `consumeGuaranteeCredit` / `decrease*` |
| Repository | `repository/CreditLedgerRepository.java` | Ledger theo đại lý (top 50) |
| Repository | `repository/OverdueDebtRepository.java` | Nợ quá hạn theo đại lý / trạng thái / đơn |
| Repository | `repository/DepositContractRepository.java` | Hợp đồng đặt cọc |
| Repository | `repository/DepositPaymentRepository.java` | Lịch sử nộp cọc |
| Service | `service/CreditService.java` | Nghiệp vụ tín dụng: hạn mức, tiêu thụ credit, xử lý quá hạn, thanh toán, nạp VTC, đặt cọc |
| Service | `service/AgencyDebtService.java` | Tạo nợ cho đơn, trả nợ, `recalculateDebts`, ghi giao dịch |
| Service | `service/InterestScheduler.java` | Tính lãi quá hạn hàng ngày (`principal × 0.04%/ngày`) |
| Scheduler | `scheduler/DebtOverdueScheduler.java` | Quét nợ quá hạn mỗi giờ |
| Controller | `controller/CreditController.java` | REST `/api/credit/**` |
| Controller | `controller/AgencyDebtController.java` | REST `/api/agency-debts/**` |
| DTO | `dto/*` | `AgencyCreditSummaryDTO`, `CreditDetailResponse`, `AgencyDebtDTO`, `PaymentRequest`, `CreditTermsRequest`, `CreditOrderRequest`, `DepositContractDTO` |
| Config | `config/DatabaseFixConfig.java` | Chạy `ALTER TABLE` thủ công lúc startup |

### 2.2. Frontend — `frontend/src`

| Trang | Vai trò |
|---|---|
| `app/credit/page.tsx` | Dashboard chi tiết tín dụng 1 đại lý: HMKD, dư nợ, ví VTC, nợ quá hạn, danh sách nợ chi tiết, dư nợ theo Người mua, ledger, modal nạp ký quỹ / thanh toán / cập nhật hạn mức |
| `app/credit/debts/page.tsx` | Danh sách công nợ chi tiết, lọc theo đại lý, tìm kiếm, phân trang client-side, thanh toán từng khoản nợ |
| `app/credit/config/page.tsx` | Cấu hình hạn mức & kỳ hạn nợ cho từng đại lý, nút "Kiểm tra nợ" (trigger overdue) |
| `modules/credit/creditApi.ts` | API client (`creditApi`, `agencyDebtApi`) |

---

## 3. Data Model

> `ddl-auto: update` (`backend/src/main/resources/application.yml`) → Hibernate tự đồng bộ schema theo entity.

### 3.1. `agent_credit` (1-1 với Agency)
`id`, `agency_id` (unique), `credit_limit`, `total_debt`, `guarantee_debt`, `vtc_available`, `vtc_hold`, `debt_term_days` (mặc định 30), `updated_at`.

### 3.2. `agency_debts`
`id`, `agency_id`, `order_id` (nullable), `agency_code`, `agency_name`, `customer_code`, `customer_name`, `customer_level`, `debt_code` (unique), `debt_type` (enum), `job_category`, `debt_term_days`, `value`, `paid_value`, `payment_date`, `recording_date`, `due_date`, `remaining_to_collect` (= `value − paid_value`, tính tự động `@PrePersist/@PreUpdate`), `a_coin`.

### 3.3. `credit_ledger`
`id`, `agency_id`, `type` (enum), `amount`, `reference_id` (orderId/paymentId...), `created_at`.

### 3.4. `overdue_debt`
`id`, `order_id` (1-1), `agency_id`, `principal_amount`, `interest_accrued`, `start_date`, `last_calculated_at`, `status` (ACTIVE/CLOSED).

### 3.5. `deposit_contracts`
`id`, `contract_number` (unique), `agency_id`, `deposit_amount`, `contract_date`, `terms`, `status` (ACTIVE/EXPIRED/CANCELLED), `signed_by`, `notes`, `paid_amount`, `created_at`, `updated_at`.

### 3.6. `deposit_payments`
`id`, `deposit_contract_id`, `amount`, `payment_date`, `notes`, `created_at`.

---

## 4. Luồng Nghiệp Vụ

### 4.1. Tạo đơn hàng → ghi nợ
```mermaid
flowchart TD
    A["Tạo đơn hàng (OrderService.createOrder)"] --> B{"tryConsumeCredit"}
    B -->|"Đủ HMKD"| C["Order.status = NEW<br/>(credit) + ghi DEBT vào ledger"]
    B -->|"Không đủ"| D["Order.status = PENDING_PAYMENT<br/>chờ thanh toán 60 phút rồi tự hủy"]
    C --> E["createDebtsForOrder"]
    E --> F["Tạo dòng nợ ORDER_VALUE (tiền hàng)"]
    E --> G["Tạo dòng nợ DELIVERY_FEE (phí giao)"]
    F --> H["Tự cấn trừ dư có (totalDebt < 0) nếu là đơn Đại lý"]
    G --> H
```

- `OrderService.java:268` gọi `creditService.tryConsumeCredit`; nếu thành công gọi `createDebtsForOrder`.
- `AgencyDebtService.createDebtsForOrder` sinh mã nợ `CN-{orderId}-PROD` / `CN-{orderId}-FEE`, kỳ hạn lấy từ đơn (`debtTermDays`) hoặc tài khoản tín dụng, mặc định 30 ngày.

### 4.2. Thanh toán / thu nợ
```mermaid
flowchart TD
    A["processPayment (API /api/credit/payments)<br/>hoặc payDebt (API /api/agency-debts/{id}/pay)"] --> B["Tăng vtcAvailable"]
    B --> C["Giảm remainingToCollect theo từng dòng AgencyDebt<br/>(có orderId = trả theo đơn; không = FIFO)"]
    C --> D["Giảm totalDebt theo khách hàng (AgencyCustomerAssignment)"]
    D --> E["Đóng OverdueDebt nếu trả hết gốc + lãi"]
    E --> F["Ghi PAYMENT vào ledger"]
    E --> G["Cộng A-coin nếu trả trước/đúng hạn<br/>floor(amount / 100.000)"]
    F --> H["recalculateDebts"]
    G --> H
```

### 4.3. Nợ quá hạn (chạy mỗi giờ — `DebtOverdueScheduler`)
```mermaid
flowchart TD
    A["Quét AgencyDebt có remaining > 0<br/>& (KHN=0 hoặc dueDate <= now)"] --> B{"Đã có OverdueDebt ACTIVE?"}
    B -->|Chưa| C["Order.status = OVERDUE"]
    C --> D["processOverdue"]
    D --> E["Trả tự động từ vtcAvailable (nếu có)"]
    E --> F["Nợ đại lý quá hạn: tạo OverdueDebt + dòng HOLD"]
    E --> G["Nợ Người mua quá hạn: recalculate chuyển<br/>guaranteeDebt → vtcHold (không tạo OverdueDebt)"]
    F --> H["recalculateDebts"]
    G --> H
```

### 4.4. Tính lãi quá hạn (chạy mỗi ngày — `InterestScheduler`)
- `interest = principal_amount × 0.0004/ngày` (cấu hình `app.credit.overdue-interest-rate`).
- Cộng vào `interest_accrued`, ghi `INTEREST` vào ledger và tạo dòng `AgencyDebt.INTEREST`.

### 4.5. Tính lại công nợ (`recalculateDebts`)
- Duyệt toàn bộ `AgencyDebt` của đại lý, cộng `remainingToCollect` theo nhóm:
  - `receiverType=CUSTOMER` + quá hạn → `vtcHold`; chưa quá hạn → `guaranteeDebt`.
  - còn lại → `totalDebt`.
- Đồng bộ `totalDebt` theo từng khách hàng trên `AgencyCustomerAssignment`.
- Nếu đại lý chưa có `AgentCredit` thì tự tạo mới.

---

## 5. Danh Sách API

### 5.1. `CreditController` — `/api/credit`

| Method | Path | Role | Mô tả |
|---|---|---|---|
| GET | `/admin/summaries` | COMPANY | Danh sách tín dụng tất cả đại lý |
| PUT | `/agents/{agencyId}/terms` | COMPANY | Cập nhật hạn mức + kỳ hạn nợ |
| GET | `/agents/{agencyId}/hmkd` | COMPANY, AGENCY | Lấy HMKD |
| GET | `/agents/{agencyId}/detail` | COMPANY, AGENCY | Chi tiết tài khoản tín dụng (overdue, ledger, customerDebts, depositContract) |
| PUT | `/agents/{agencyId}/limit` | COMPANY | Cập nhật hạn mức |
| POST | `/agents/{agencyId}/deposit` | COMPANY | Nạp ký quỹ VTC (gắn hợp đồng hoặc chung) |
| GET | `/deposit-contracts/agency/{agencyId}` | COMPANY, AGENCY | DS hợp đồng đặt cọc |
| GET | `/deposit-contracts/{id}` | COMPANY, AGENCY | Chi tiết hợp đồng + lịch sử nộp cọc |
| POST | `/orders` | COMPANY, AGENCY | Tiêu thụ tín dụng cho 1 đơn |
| POST | `/payments` | COMPANY, AGENCY | Thanh toán nợ |
| POST | `/admin/recalculate/{agencyId}` | COMPANY | Tính lại toàn bộ công nợ |
| POST | `/admin/trigger-interest` | COMPANY | Kích hoạt tính lãi thủ công |
| POST | `/admin/trigger-overdue` | COMPANY | Kích hoạt kiểm tra nợ quá hạn |

### 5.2. `AgencyDebtController` — `/api/agency-debts`

| Method | Path | Role | Mô tả |
|---|---|---|---|
| GET | `/` | COMPANY, AGENCY | Tất cả nợ (AGENCY chỉ thấy nợ của mình) |
| GET | `/agency/{agencyId}` | COMPANY, AGENCY | Nợ theo đại lý (AGENCY bị chặn đại lý khác) |
| GET | `/order/{orderId}` | COMPANY, AGENCY | Nợ theo đơn |
| POST | `/{debtId}/pay?amount=` | COMPANY | Thanh toán 1 khoản nợ cụ thể |

---

## 6. Vấn Đề / Gap Phát Hiện Khi Kiểm Tra

### 6.1. Rủi ro kỹ thuật
1. **Mã nợ không đảm bảo unique khi tạo lại**: `debt_code` = `CN-{orderId}-PROD/FEE` (không có UUID), cột `unique = true`. Kịch bản đơn `PENDING_PAYMENT` → `confirmPayment` gọi lại `createDebtsForOrder` sẽ có nguy cơ vi phạm constraint (đặc biệt khi đơn bị tạo lại / resync).
2. **`DatabaseFixConfig` chạy `ALTER TABLE` lúc startup**: không an toàn (dùng JdbcTemplate thủ công), cần thay bằng migration chuẩn (Flyway/Liquibase) hoặc sửa mapping entity cho đúng.
3. **Dòng giao dịch lưu `value` âm**: PAYMENT/DEPOSIT/REFUND ghi `value = −amount`, `paidValue = 0` → `remainingToCollect` âm; chỉ "may mắn" được bỏ qua vì `recalculateDebts` lọc `remaining <= 0`. Cần chuẩn hoá kiểu ghi để không phụ thuộc quy ước ngầm.
4. **`tryConsumeCredit` ghi cứng `order.status = "NEW"`** (CreditService.java:123) — không nhất quán với các luồng đổi trạng thái ở nơi khác.
5. **Ledger chỉ giữ 50 bản ghi** (`findTop50ByAgencyIdOrderByCreatedAtDesc`) — không đủ cho đối soát lâu dài.
6. **Danh sách nợ phân trang client-side** — hiệu năng kém khi dữ liệu lớn; cần phân trang/export phía server.

### 6.2. Thiếu tính năng
7. **Không có API tạo/cập nhật hợp đồng đặt cọc** — chỉ có xem + nạp tiền; không quản lý được status EXPIRED/CANCELLED.
8. **Lãi suất không cấu hình được từ UI** — chỉ `@Value` mặc định `0.0004` trong `application.yml`.
9. **A-coin không tính đồng nhất**: `AgencyDebtService.payDebt` có thưởng A-coin nhưng `CreditService.processPayment` thì không.
10. **Không có export Excel/PDF**, không có báo cáo tổng hợp công nợ, không có audit trail đầy đủ.
11. **Không có thông báo nợ quá hạn** (dù hệ thống đã có WebSocket).

### 6.3. Bảo mật & UI
12. `GET /api/agency-debts/order/{orderId}` không kiểm tra quyền của role AGENCY (có thể xem đơn của đại lý khác).
13. Giao diện `/credit` dùng inline-style khác hẳn design system (trong khi `/credit/config` dùng `DataTable`, `Badge`, `GlassCard`...) — cần chuẩn hoá.
14. Trùng logic ghi ledger/ghi nợ giữa `CreditService` và `AgencyDebtService` — dễ lệch khi sửa.

---

## 7. Kế Hoạch Nâng Cấp (Roadmap)

### Giai đoạn 1 — Củng cố nền tảng (ưu tiên cao)
- [ ] Sinh mã công nợ có UUID / cơ chế chống trùng (`debt_code` unique) trong `createDebtsForOrder`.
- [ ] Thay `DatabaseFixConfig` bằng migration chuẩn; xoá logic `ALTER TABLE` khỏi startup.
- [ ] Chuẩn hoá cách ghi dòng giao dịch (PAYMENT/DEPOSIT/REFUND) — tách bạch "giá trị" và "số dư còn lại", bỏ quy ước `value` âm.
- [ ] Bỏ ghi cứng `order.status = "NEW"` trong `tryConsumeCredit`, dùng chung cơ chế đổi trạng thái.
- [ ] Thêm phân trang + tìm kiếm phía server cho `/api/agency-debts`; bỏ phân trang client-side.
- [ ] Thêm validation đầu vào (amount dương, hợp đồng tồn tại, quyền truy cập).

### Giai đoạn 2 — Hoàn thiện nghiệp vụ
- [ ] API CRUD hợp đồng đặt cọc (`POST/PUT/PATCH`, hủy/đóng hợp đồng) + UI quản lý trên `/credit`.
- [ ] Cấu hình lãi suất quá hạn qua UI (lưu DB, thay cho `@Value` cứng).
- [ ] Tính A-coin thống nhất giữa `payDebt` và `processPayment`.
- [ ] Gộp `InterestScheduler` và `DebtOverdueScheduler` thành 1 pipeline quá hạn rõ ràng; xử lý nợ Người mua quá hạn có bản ghi riêng.
- [ ] Thêm bảng tổng hợp `overdue_debt` cho cả đối tượng Đại lý và Người mua.
- [ ] Mở rộng `credit_ledger`: lưu mô tả, người thao tác, loại đối tượng — phục vụ audit.

### Giai đoạn 3 — Trải nghiệm & Báo cáo
- [ ] Kiểm tra/khóa quyền role AGENCY cho tất cả endpoint (đặc biệt `/order/{orderId}`).
- [ ] Chuẩn hoá UI `/credit` theo design system (DataTable, GlassCard, Badge, Pagination).
- [ ] Thông báo nợ quá hạn qua WebSocket (tận dụng cấu hình đã có).
- [ ] Báo cáo công nợ tổng hợp + export Excel/PDF (theo đại lý, theo kỳ, theo hạn mức).
- [ ] Dashboard tổng: tổng dư nợ, tổng nợ quá hạn, tỷ lệ trả đúng hạn, cảnh báo vượt hạn mức.

---

## 8. Tham chiếu file chính

| Nghiệp vụ | Vị trí |
|---|---|
| Tạo nợ khi lập đơn | `OrderService.java:268-277`, `AgencyDebtService.java:38-133` |
| Tiêu thụ hạn mức | `CreditService.java:107-127`, `AgentCreditRepository.java:17-33` |
| Thanh toán nợ | `CreditService.java:209-256`, `AgencyDebtService.java:146-198` |
| Xử lý quá hạn | `DebtOverdueScheduler.java:43-89`, `CreditService.java:138-203` |
| Tính lãi quá hạn | `InterestScheduler.java:37-60` |
| Tính lại công nợ | `AgencyDebtService.java:199-263` |
| Nạp ký quỹ / đặt cọc | `CreditService.java:276-335`, `CreditController.java:133-216` |
| Cấu hình hạn mức/kỳ hạn | `CreditService.java:62-99`, `CreditController.java:52-60` |
