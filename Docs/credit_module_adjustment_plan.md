# KẾ HOẠCH NÂNG CẤP VÀ ĐIỀU CHỈNH TOÀN DIỆN MODULE CÔNG NỢ (APP VINAGO)
*(Căn cứ theo Tài liệu Đặc tả Nghiệp vụ Module Công nợ - Phiên bản cập nhật V7 / V8 / V9)*

---

## 1. TỔNG QUAN & PHÂN TÍCH HIỆN TRẠNG (GAP ANALYSIS)

### 1.1. Bản chất mô hình đối tượng trong hệ thống
Trong hệ thống Vinago:
- **Khách hàng (KH)** chịu trách nhiệm pháp lý và nghĩa vụ thanh toán với Công ty Tân Thịnh / Vinago. Trên hệ thống, KH tương ứng với thực thể `Agency` (gồm 2 loại: `WHOLESALE` - Khách bán Sỉ và `RETAIL` - Khách bán Lẻ).
- **Người mua (NM)** là đối tượng nhận hàng trong từng giao dịch:
  - Giao dịch **"Tôi mua"**: KH mua cho chính mình ($\text{NM} \equiv \text{KH}$).
  - Giao dịch **"Tôi bán"**: Khách bán Sỉ đặt giao cho Người mua khác ($\text{NM} \ne \text{KH}$, tương ứng thực thể `Customer` được gán vào `Agency`).
- Công nợ được quản lý và theo dõi xuyên suốt trên từng khoản phát sinh theo **đúng cặp KH – NM**.

### 1.2. Bảng đối chiếu chênh lệch (Gap Analysis)

| Hạng mục | Hiện trạng hệ thống (V6 cũ) | Đặc tả mới (V7 / V8 / V9) | Mức độ chênh lệch & Giải pháp |
| :--- | :--- | :--- | :--- |
| **1. Thiết lập HMN & KHN** | Gán cứng trực tiếp vào `AgentCredit` (`creditLimit`, `debtTermDays`) hoặc cờ `has_hmn`, `hmn_amount`. Không có vòng đời phiên bản. | Quản lý độc lập theo danh sách: `Nháp` $\rightarrow$ `Chờ áp dụng` $\rightarrow$ `Đang áp dụng` $\rightarrow$ `Ngưng áp dụng` / `Hủy`. Hỗ trợ Import file, duyệt ngày áp dụng, tự động kết thúc bản cũ. Ràng buộc: $\text{KHN} = 0 \Rightarrow \text{HMN} = 0$. | **LỚN** – Xây dựng bảng `customer_credit_settings` và service xử lý vòng đời duyệt/áp dụng. |
| **2. Giao dịch Tăng/Giảm CN** | Chỉ tự động sinh một số dòng `AgencyDebt` khi đặt hàng; chưa có phân loại ma trận nghiệp vụ kế toán. | Danh mục giao dịch tăng giảm CN với **15 hạng mục công việc** (Thanh toán, Tăng giảm, Phí phát sinh). Theo dõi rõ ảnh hưởng đến **Doanh thu (DT)** và **Tiền thu (TT)**. Gắn cờ cố định `Loại KH` tại thời điểm phát sinh. | **LỚN** – Xây dựng bảng `debt_transactions` với đầy đủ 15 hạng mục, cờ ảnh hưởng DT/TT và duyệt 2 bước (`Nháp` $\rightarrow$ `Đã xác nhận` / `Từ chối`). |
| **3. Cấu trúc Quản lý Công nợ** | Chỉ có `value` và `paidValue` đơn giản trên `AgencyDebt`. | Bổ sung các chỉ tiêu tài chính cốt lõi: `Đã thanh toán`, `Cấn trừ TBL`, `Khôi phục TBL`, `Còn phải thu`, `NM nợ KH`. Công thức: $\text{Còn phải thu} = \text{Giá trị} - \text{Đã thanh toán} - \text{Cấn trừ TBL}$. | **TRUNG BÌNH** – Mở rộng bảng `agency_debts` với các trường cấn trừ/khôi phục và cập nhật logic tính toán. |
| **4. Nguyên tắc Cấn trừ & Khôi phục TBL** | Cấn trừ đơn giản từ ví ký quỹ `vtcAvailable`, chưa phân theo 3 trường hợp của V8. Chưa có quy tắc khôi phục TBL làm giảm Tiền thu. | **Quy tắc 3 trường hợp (V8)**:<br>1. *Khách bán Lẻ*: Không dùng TBL cấn trừ.<br>2. *Khách Sỉ (Tôi mua)*: Dùng TBL cấn trừ, không ghi nhận NM nợ KH.<br>3. *Khách Sỉ (Tôi bán)*: Dùng TBL cấn trừ, ghi nhận **NM nợ KH**. Khi NM trả nợ vượt dư nợ cty $\rightarrow$ **Khôi phục TBL** (TBL tăng, Tiền thu giảm, NM nợ KH giảm). | **RẤT QUAN TRỌNG** – Xây dựng engine `DebtSettlementEngine` thực hiện cấn trừ cuốn chiếu và khôi phục TBL chuẩn xác 100%. |
| **5. Thời điểm tự động Cấn trừ TBL** | Chỉ xử lý khi kích hoạt thủ công hoặc khi đơn quá hạn. | Tự động hóa:<br>- Nợ quá hạn: Ngay khi số dư $\text{TBL} > 0$.<br>- Nợ đến hạn: **23:00 ngày đến hạn** khi $\text{TBL} > 0$.<br>- KHN = 0: Ngay khi ghi nhận công nợ. | **TRUNG BÌNH** – Cấu hình Spring Scheduler chạy lúc 23:00 hàng ngày và event-driven khi nộp TBL. |
| **6. Chuyển loại Khách hàng (Sỉ $\leftrightarrow$ Lẻ)** | Chưa ràng buộc điều kiện nợ khi chuyển loại. | - Lẻ $\rightarrow$ Sỉ: Điều kiện $\text{Công nợ} = 0$. Reset cấp về *Thạch Anh I*.<br>- Sỉ $\rightarrow$ Lẻ: $\text{Số dư TBL} \ge \text{Công nợ hiện tại}$ $\rightarrow$ Cấn trừ TBL để $\text{Công nợ} = 0$. Reset cấp về *Chưa xếp hạng*. | **TRUNG BÌNH** – Thêm validation và execution flow khi chuyển đổi loại đại lý/khách hàng. |
| **7. Xét Cấp bậc theo Chu kỳ [n] tháng** | Cấp bậc tĩnh, chưa có lịch sử và chưa có scheduler xét tự động. | Xét trên **DT kỳ hiện tại** lúc **23:00 ngày cuối kỳ [n] tháng** (chỉ tăng, không giảm). Lúc 23:00 cuối năm: reset DT xét cấp bậc về 0, giữ cấp bậc. Quản lý danh sách **Lịch sử thay đổi cấp bậc** & nút chỉnh [n] tháng. | **LỚN** – Xây dựng bảng `customer_ranking_history`, bảng cấu hình chu kỳ xét, và scheduler định kỳ. |
| **8. Thông báo App** | Thông báo đẩy chưa bám sát nghiệp vụ công nợ. | Tự động gửi thông báo:<br>- Nhắc NQH: 14:00 ngày có NQH.<br>- Nhắc NĐH: 18:00 (trước $n$ ngày) & 09:00 (ngày đến hạn).<br>- Thông báo nghiệp vụ ngay khi phát sinh (Nộp TBL, Cấn trừ TBL, Khôi phục TBL, Thanh toán...). | **TRUNG BÌNH** – Xây dựng scheduler nhắc nợ và notification triggers. |

---

## 2. THIẾT KẾ KIẾN TRÚC & MÔ HÌNH DỮ LIỆU (DATA MODEL)

### 2.1. Sơ đồ Quan hệ Thực thể (ERD)

```mermaid
erDiagram
    Agencies ||--o{ CustomerCreditSetting : "has settings"
    Agencies ||--o{ DebtTransaction : "customer in transaction"
    Customers ||--o{ DebtTransaction : "buyer in transaction"
    Agencies ||--o{ AgencyDebt : "owes debt"
    Customers ||--o{ AgencyDebt : "buyer linked debt"
    Agencies ||--o{ GuaranteeTransaction : "deposits/offsets"
    Agencies ||--o{ CustomerRankHistory : "rank changes"

    CustomerCreditSetting {
        bigint id PK
        bigint agency_id FK
        numeric credit_limit
        int debt_term_days
        timestamp effective_from
        timestamp effective_to
        varchar status "DRAFT, PENDING, ACTIVE, INACTIVE, CANCELLED"
        varchar note
    }

    DebtTransaction {
        bigint id PK
        varchar transaction_code "CNOx / Bravo"
        bigint agency_id FK
        bigint customer_id FK
        varchar transaction_type "PAYMENT, ADJUSTMENT, SURCHARGE"
        varchar debt_type "ORDER, INCREASE, DECREASE"
        varchar job_category "15 categories"
        numeric amount
        varchar agency_type "WHOLESALE, RETAIL"
        boolean affects_revenue
        boolean affects_cash_inflow
        varchar status "DRAFT, CONFIRMED, REJECTED"
        timestamp confirmed_at
    }

    AgencyDebt {
        bigint id PK
        bigint agency_id FK
        bigint customer_id FK
        bigint order_id FK
        varchar debt_code
        varchar debt_type
        varchar job_category
        int debt_term_days
        numeric value
        numeric paid_value
        numeric guarantee_offset_value
        numeric guarantee_restored_value
        numeric remaining_to_collect
        numeric buyer_debt_to_customer
        varchar agency_type
        timestamp recording_date
        timestamp due_date
        timestamp payment_date
    }

    GuaranteeTransaction {
        bigint id PK
        varchar transaction_code "TBLx / Bravo"
        bigint agency_id FK
        bigint customer_id FK
        varchar debt_code FK
        varchar transaction_type "INCREASE, DECREASE"
        varchar job_category "DEPOSIT, RESTORE, REDUCE, REFUND, OFFSET"
        numeric amount
        boolean affects_cash_inflow
        varchar status "DRAFT, CONFIRMED, REJECTED"
        timestamp confirmed_at
    }

    CustomerRankHistory {
        bigint id PK
        bigint agency_id FK
        varchar old_rank
        varchar new_rank
        numeric revenue_evaluated
        varchar source "REACH_REVENUE, YEAR_END_RESET, INITIAL"
        timestamp changed_at
    }
```

### 2.2. Chi tiết các bảng dữ liệu bổ sung / cập nhật

1. **`customer_credit_settings`** (Quản lý thiết lập HMN & KHN):
   - `agency_id`: ID Khách hàng (Đại lý).
   - `credit_limit`: Hạn mức nợ ($\ge 0$).
   - `debt_term_days`: Kỳ hạn nợ ($\ge 0$). Ràng buộc: $\text{debt\_term\_days} = 0 \Rightarrow \text{credit\_limit} = 0$.
   - `effective_from`: Ngày áp dụng (`HH:mm dd/MM/yyyy`).
   - `effective_to`: Ngày kết thúc (cập nhật khi chuyển sang `INACTIVE`).
   - `status`: `DRAFT` (Nháp), `PENDING_EFFECTIVE` (Chờ áp dụng), `ACTIVE` (Đang áp dụng), `INACTIVE` (Ngưng áp dụng), `CANCELLED` (Hủy).
   - `created_by`, `updated_by`, `note`.

2. **`debt_transactions`** (Giao dịch Tăng/Giảm Công nợ & Thanh toán):
   - `transaction_code`: Mã tự sinh `CNOx` hoặc mã Bravo.
   - `agency_id`, `customer_id`: Cặp KH – NM.
   - `transaction_type`: `PAYMENT` (Thanh toán), `ADJUSTMENT` (Tăng giảm), `SURCHARGE` (Phí phát sinh).
   - `debt_type`: `ORDER_DEBT` (Đơn hàng), `INCREASE_DEBT` (Tăng công nợ), `DECREASE_DEBT` (Giảm công nợ).
   - `job_category`: 15 hạng mục công việc chuẩn theo ma trận.
   - `amount`: Giá trị giao dịch ($> 0$).
   - `revenue_impact`: `NONE`, `INCREASE`, `DECREASE`.
   - `cash_inflow_impact`: `NONE`, `INCREASE`, `DECREASE`.
   - `agency_type_snapshot`: `WHOLESALE` hoặc `RETAIL` ghi nhận tại thời điểm phát sinh.
   - `status`: `DRAFT`, `CONFIRMED`, `REJECTED`.
   - `reject_reason`, `confirmed_at`.

3. **Mở rộng bảng `agency_debts`**:
   - Thêm cột `guarantee_offset_value` (Cấn trừ TBL).
   - Thêm cột `guarantee_restored_value` (Khôi phục TBL).
   - Thêm cột `buyer_debt_to_customer` (Khoản NM nợ KH).
   - Cột `remaining_to_collect` tính bằng:
     $$\text{Remaining} = \text{Value} - \text{PaidValue} - \text{GuaranteeOffsetValue}$$
   - Thêm cột `agency_type_snapshot` (`WHOLESALE` / `RETAIL`).

4. **`guarantee_transactions`** (Giao dịch Tăng/Giảm Tiền bảo lãnh):
   - `transaction_code`: Mã tự sinh `TBLx` hoặc mã Bravo.
   - `agency_id`, `customer_id`, `debt_code`.
   - `transaction_type`: `INCREASE_TBL`, `DECREASE_TBL`.
   - `job_category`: `DEPOSIT` (Nộp TBL), `RESTORE` (Khôi phục TBL), `ADJUST_DECREASE` (Điều chỉnh giảm TBL), `REFUND` (Chi trả lại TBL), `OFFSET` (Cấn trừ TBL).
   - `amount`, `affects_cash_inflow`, `status`, `confirmed_at`.

5. **`customer_rank_histories` & `ranking_settings`**:
   - Lưu trữ lịch sử tăng bậc và cấu hình chu kỳ xét $[n]$ tháng.

---

## 3. THIẾT KẾ LOGIC XỬ LÝ NGHIỆP VỤ (BUSINESS LOGIC ENGINE)

### 3.1. Engine Cấn trừ Công nợ & Tiền bảo lãnh (`DebtSettlementEngine`)

```mermaid
flowchart TD
    Start["Nhận khoản Thanh toán / Giảm CN của Người mua (NM) cho Khách hàng (KH)"] --> Step1["Bước 1: Trừ cuốn chiếu các khoản nợ của cặp KH-NM với Công ty"]
    Step1 --> Order["Thứ tự ưu tiên: Nợ quá hạn (NQH) -> Đến hạn hôm nay (NĐH) -> Nợ trong hạn (NTH)"]
    Order --> CheckRemaining{"Khoản thanh toán còn dư sau Bước 1?"}
    CheckRemaining -- Không --> Done["Kết thúc: Cập nhật Còn phải thu của các khoản nợ"]
    CheckRemaining -- Có --> CheckCase{"Loại giao dịch thuộc trường hợp nào?"}

    CheckCase -- "Khách bán Lẻ HOẶC Khách Sỉ Tôi mua (NM = KH)" --> ExcessCredit["Ghi nhận là 'Thanh toán dư' (Công nợ âm) của cặp KH-NM"]
    CheckCase -- "Khách bán Sỉ Tôi bán (NM != KH)" --> CheckBuyerDebt{"Cặp KH-NM có khoản 'NM nợ KH' > 0?"}

    CheckBuyerDebt -- Có --> RestoreTBL["Khôi phục Tiền bảo lãnh (TBL):<br>- Số tiền = Min(Tiền dư, NM nợ KH)<br>- Số dư TBL TĂNG<br>- Tiền thu GIẢM<br>- NM nợ KH GIẢM"]
    RestoreTBL --> CheckStillExcess{"Tiền thanh toán vẫn còn dư sau khôi phục TBL?"}
    CheckStillExcess -- Có --> ExcessCredit
    CheckStillExcess -- Không --> Done
    CheckBuyerDebt -- Không --> ExcessCredit
```

### 3.2. Công thức tính Hạn mức khả dụng (HMKD)
$$\text{HMKD}_{\text{Sỉ}} = (\text{Số dư TBL} + \text{HMN} + \text{Thanh toán dư}) - (\text{Công nợ hiện tại} + \text{Đơn hàng đang giữ tồn})$$
$$\text{HMKD}_{\text{Lẻ}} = (\text{HMN} + \text{Thanh toán dư}) - (\text{Công nợ hiện tại} + \text{Đơn hàng đang giữ tồn})$$

> [!NOTE]
> - Nếu $\text{HMKD} < 0$, giá trị thể hiện số tiền vượt hạn mức cần thanh toán để được chốt đơn hàng mới.
> - Tiền thanh toán dư hiển thị dưới dạng công nợ âm và làm tăng HMKD.

### 3.3. Tự động hóa Cấn trừ TBL theo Scheduler
1. **Lúc 23:00 hàng ngày**: Quét tất cả các khoản nợ có `due_date` là ngày hôm nay ($\text{Nợ đến hạn}$) mà $\text{Còn phải thu} > 0$. Nếu Khách bán Sỉ có $\text{Số dư TBL} > 0$, tự động cấn trừ cuốn chiếu.
2. **Ngay khi phát sinh Nợ quá hạn hoặc khi nộp thêm TBL**: Tự động kích hoạt cấn trừ nợ quá hạn.
3. **Khi Khách hàng có $\text{KHN} = 0$**: Cấn trừ ngay tại thời điểm ghi nhận công nợ.

### 3.4. Logic Xét cấp bậc Khách bán Sỉ
- **Căn cứ**: Doanh thu kỳ hiện tại ($\text{DT Tôi mua kỳ hiện tại} + \text{DT Tôi bán kỳ hiện tại}$).
- **Thời gian xét**: Lúc 23:00 ngày cuối mỗi kỳ $[n]$ tháng.
- **Quy tắc**: Chỉ tăng cấp bậc, không hạ bậc.
- **Cuối năm**: 23:00 ngày 31/12, cập nhật cấp bậc xong thì giữ cấp bậc cho năm mới và reset Doanh thu xét cấp bậc về 0.

---

## 4. KẾ HOẠCH GIAO DIỆN NGƯỜI DÙNG (UI/UX PLAN)

### 4.1. Web CMS Quản trị (Next.js)

```
app/
└── admin/ (hoặc credit/)
    ├── credit-settings/         # 1. Trang Thiết lập công nợ (HMN & KHN)
    │   ├── page.tsx             # Danh sách: Bộ lọc, nút Duyệt/Hủy/Xóa
    │   └── components/          # Modal Tạo mới (Chọn KH / Import Excel), Form sửa Nháp
    ├── debt-transactions/       # 2. Giao dịch Tăng/Giảm công nợ
    │   ├── page.tsx             # Danh sách 15 hạng mục, trạng thái Nháp/Đã xác nhận
    │   └── components/          # 3 Modals: Tạo Thanh toán, Tạo Tăng/Giảm, Tạo Phí
    ├── debt-management/         # 3. Quản lý Công nợ chi tiết
    │   └── page.tsx             # Bảng chi tiết: Cấn trừ TBL, Khôi phục TBL, NM nợ KH
    ├── guarantee-deposits/      # 4. Quản lý Tiền bảo lãnh (TBL)
    │   └── page.tsx             # Danh sách TBL, Nộp TBL, Chi trả, Cấn trừ, Khôi phục
    ├── rankings/                # 5. Kênh phân phối: Lịch sử thay đổi cấp bậc
    │   └── page.tsx             # Danh sách lịch sử + Nút cấu hình kỳ xét [n] tháng
    └── agencies/[id]/           # 6. Nâng cấp Tab Công nợ & Tab TBL tại trang Chi tiết KH
        └── components/          # Tab Tổng quan, Tab TBL, Tab Công nợ (Tổng & Chi tiết theo NM)
```

### 4.2. Mobile App (React Native / Expo)
- **Màn hình Công nợ & Tiền bảo lãnh**:
  - Khách bán Sỉ: Hiển thị Card Tiền bảo lãnh hiện có, HMKD, Công nợ hiện tại, Nợ quá hạn, Nợ đến hạn hôm nay.
  - Khách bán Lẻ: Làm mờ/ẩn các trường liên quan đến TBL; hiển thị HMKD theo công thức bán lẻ.
  - Tab Danh sách công nợ chi tiết: Phân tách rõ khoản Tôi mua vs Tôi bán.
- **Phân quyền tài khoản phụ**:
  - Tùy chọn quyền `"Không thấy thông tin công nợ"`: Ẩn tab công nợ, số dư nợ, nhưng khi đặt hàng vẫn nhận popup cảnh báo nếu bị chặn do NQH/vượt HMKD.
- **Push Notification tự động**:
  - Nhắc NQH (14:00), nhắc NĐH lần 1 (18:00 trước $n$ ngày), nhắc NĐH lần 2 (09:00 ngày đến hạn).

---

## 5. LỘ TRÌNH TRIỂN KHAI THEO GIAI ĐOẠN (5 PHASES)

```mermaid
flowchart LR
    Phase1["Phase 1:<br>Database Schema & Entities"] --> Phase2["Phase 2:<br>Core Business Engine"]
    Phase2 --> Phase3["Phase 3:<br>Backend APIs & Schedulers"]
    Phase3 --> Phase4["Phase 4:<br>Frontend CMS Web"]
    Phase4 --> Phase5["Phase 5:<br>Mobile App & Notification"]
```

### Phase 1: Kiến tạo Schema Database & Entity JPA (2 ngày)
- Viết migration script Flyway/Liquibase tạo các bảng:
  - `customer_credit_settings`
  - `debt_transactions`
  - `guarantee_transactions`
  - `customer_rank_histories` & `ranking_settings`
- Bổ sung các trường trên `agency_debts`: `guarantee_offset_value`, `guarantee_restored_value`, `buyer_debt_to_customer`, `agency_type_snapshot`.
- Tạo các Entity JPA, Repository, DTO tương ứng trên Spring Boot.

### Phase 2: Core Engine Cấn trừ, Khôi phục TBL & Chuyển loại KH (3 ngày)
- Phát triển `DebtSettlementEngine`:
  - Thuật toán cấn trừ nợ cuốn chiếu theo cặp KH – NM (NQH $\rightarrow$ NĐH $\rightarrow$ NTH).
  - Thuật toán xử lý 3 trường hợp: Khách Lẻ, Khách Sỉ (Tôi mua), Khách Sỉ (Tôi bán).
  - Nghiệp vụ khôi phục TBL khi Người mua thanh toán vượt dư nợ cty.
  - Kiểm tra và tính toán chuẩn xác $\text{HMKD}_{\text{Sỉ}}$ và $\text{HMKD}_{\text{Lẻ}}$.
- Viết unit tests kiểm thử 100% các kịch bản ma trận thanh toán và cấn trừ/khôi phục TBL.
- Logic kiểm soát chuyển đổi loại KH (Lẻ $\rightarrow$ Sỉ: $\text{Công nợ} = 0$; Sỉ $\rightarrow$ Lẻ: $\text{TBL} \ge \text{Công nợ}$).

### Phase 3: Xây dựng RESTful APIs & Schedulers Định kỳ (3 ngày)
- **APIs Thiết lập công nợ**: CRUD, Import file, Duyệt, Hủy, Xóa.
- **APIs Giao dịch Tăng/Giảm CN & TBL**: 3 luồng tạo (Thanh toán, Tăng/Giảm, Phí phát sinh), Duyệt/Từ chối.
- **APIs Quản lý công nợ & Chi tiết KH/NM**: Aggregation số liệu theo thời gian, theo cặp KH-NM.
- **APIs Cấp bậc & Chu kỳ xét**: Lịch sử cấp bậc, cấu hình $[n]$ tháng.
- **Schedulers**:
  - `DebtOverdueScheduler`: Tự động cấn trừ TBL lúc 23:00 ngày đến hạn và khi NQH.
  - `CustomerRankScheduler`: Xét cấp bậc 23:00 ngày cuối kỳ $[n]$ tháng và reset cuối năm.
  - `DebtNotificationScheduler`: Quét gửi thông báo nhắc nợ lúc 09:00, 14:00, 18:00.

### Phase 4: Giao diện Web CMS Admin (Next.js) (4 ngày)
- Xây dựng 4 màn hình quản trị chuyên biệt:
  1. Trang Thiết lập công nợ khách hàng (với chức năng import file và quản lý trạng thái).
  2. Trang Giao dịch Tăng/Giảm công nợ (3 form tạo nhanh: Thanh toán, Tăng giảm, Phí).
  3. Trang Quản lý Công nợ (bảng theo dõi đầy đủ các cột Cấn trừ TBL, Khôi phục TBL, NM nợ KH).
  4. Trang Giao dịch Tiền bảo lãnh (Nộp TBL, Chi trả, Cấn trừ, Khôi phục).
- Nâng cấp Trang Chi tiết Khách hàng: Tab Tổng quan, Tab Tiền bảo lãnh, Tab Công nợ (Tổng & Chi tiết theo NM).
- Nâng cấp Trang Chi tiết Người mua: Tab Công nợ NM.
- Trang Lịch sử thay đổi cấp bậc & điều chỉnh kỳ xét $[n]$ tháng trong Kênh phân phối.

### Phase 5: Tích hợp Mobile App & Bàn giao (3 ngày)
- Cập nhật API client và màn hình `DebtScreen.tsx` trên Mobile App Vinago.
- Áp dụng phân quyền tài khoản phụ `"Không thấy thông tin công nợ"`.
- Tích hợp push notification nhắc nợ và thông báo phát sinh nghiệp vụ.
- Kiểm thử tích hợp toàn diện (E2E testing), nghiệm thu và lập tài liệu hướng dẫn vận hành.

