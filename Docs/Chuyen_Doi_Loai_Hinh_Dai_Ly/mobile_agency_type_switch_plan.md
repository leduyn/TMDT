# Kế hoạch Triển khai: Yêu cầu Chuyển đổi 2 chiều Khách lẻ (RETAIL) ↔ Khách sỉ (WHOLESALE) trên Mobile

> **Trạng thái**: Đã phê duyệt & Chốt nghiệp vụ (2026-11-28)

---

## 1. Mục tiêu & Quy tắc Nghiệp vụ đã chốt

Xây dựng hoàn chỉnh luồng **tự phục vụ (self-service)** trên ứng dụng Mobile và quản trị xét duyệt trên Web cho phép chủ tài khoản Đại lý yêu cầu chuyển đổi 2 chiều giữa **Khách lẻ (`RETAIL`)** và **Khách sỉ (`WHOLESALE`)**:

1. **Phê duyệt 2 chiều bắt buộc**:
   - Cả chiều **Nâng cấp (`RETAIL → WHOLESALE`)** và chiều **Chuyển về Khách lẻ (`WHOLESALE → RETAIL`)** đều tạo yêu cầu (`PENDING`) gửi lên Công ty (**Admin**) phê duyệt.
   - Chỉ **Chủ tài khoản Đại lý (`!isStaff`)** mới có quyền gửi hoặc hủy yêu cầu chuyển đổi loại tài khoản.
2. **Ràng buộc Công nợ & Cấn trừ Tiền bảo lãnh (TBL) khi chuyển `WHOLESALE → RETAIL`**:
   - **Khi Đại lý gửi yêu cầu trên Mobile**: Hệ thống tính toán và hiển thị rõ:
     - Tổng công nợ chưa thanh toán (`totalDebt`)
     - Số dư Tiền bảo lãnh (`guaranteeBalance`)
     - Số tiền dự kiến cấn trừ từ TBL (`estimatedOffsetAmount = min(totalDebt, guaranteeBalance)`)
     - Dư nợ còn lại dự kiến sau cấn trừ TBL (`remainingDebtAfterOffset = max(0, totalDebt - guaranteeBalance)`)
     - Nếu vẫn còn nợ sau cấn trừ TBL → **VẪN CHO PHÉP GỬI YÊU CẦU** kèm cảnh báo số nợ nổi bật cho cả Đại lý và Admin.
   - **Khi Admin phê duyệt (`WHOLESALE → RETAIL`)**:
     - Hệ thống tự động dùng **Tiền bảo lãnh (TBL)** để cấn trừ toàn bộ các khoản công nợ còn lại của đại lý (`executeFullGuaranteeOffsetForDowngrade`, ghi nhận đầy đủ giao dịch `GuaranteeTransaction`, `DebtPaymentAllocation`, `FinancialAuditLedger`).
     - Admin cũng có nút **"Cấn trừ TBL vào nợ ngay"** ngay trên modal duyệt để chủ động cấn trừ trước nếu muốn đại lý thấy số dư nợ ròng cần thanh toán nốt.
     - **Điều kiện cứng khi xác nhận duyệt**: Admin **CHỈ ĐƯỢC XÁC NHẬN PHÊ DUYỆT KHI ĐÃ CẤN TRỪ HẾT NỢ (`remainingDebtAfterOffset == 0`)**. Nếu sau khi dùng hết TBL mà vẫn còn dư nợ > 0, hệ thống chặn duyệt và báo rõ số tiền còn thiếu cần tất toán.
3. **Tài khoản Nhân viên đại lý (`AgencyStaff`)**:
   - **Khách lẻ (`RETAIL`) VẪN CÓ tài khoản nhân viên**: KHÔNG tự động khóa/vô hiệu hóa các tài khoản nhân viên con và giữ nguyên tính năng quản lý nhân viên cho cả Khách lẻ lẫn Khách sỉ.
4. **Tự động đồng bộ phiên Mobile**:
   - Ngay khi Admin phê duyệt đổi loại tài khoản, Mobile tự đồng bộ `agencyType` trong `AuthContext` & `AsyncStorage`, làm mới bảng giá/giỏ hàng và `BuyerContext` tự động xóa `selectedCustomer` khi chuyển sang `RETAIL`.

---

## 2. Hiện trạng & Các lỗi tồn đọng cần khắc phục

| # | Vị trí | Vấn đề hiện tại | Cách xử lý |
|---|--------|----------------|------------|
| 1 | `AgencyService.requestUpgrade` | Chỉ cho phép `RETAIL → WHOLESALE`. | Mở rộng thành `requestTypeChange` hỗ trợ 2 chiều (`UPGRADE` & `DOWNGRADE`). |
| 2 | `AgencyService.approveUpgrade` | Hardcode `agency.setType(AgencyType.WHOLESALE)` và không gọi `activationIncentiveEvaluationService`. | Đọc `targetType = AgencyType.valueOf(history.getNewType())`; nếu `RETAIL` thì bắt buộc cấn trừ TBL & kiểm tra hết nợ; nếu `WHOLESALE` thì gọi `evaluateAndEnrollAgency`. |
| 3 | `AgencyTypeChangeHistory` | Dùng chung cột `reason` để lưu trạng thái nên mất lý do yêu cầu & lý do từ chối. | Bổ sung các cột chuẩn: `status`, `direction`, `request_reason`, `reject_reason`, `requested_by_name`, `reviewed_by`, `reviewed_by_name`, `reviewed_at`, `debt_snapshot`, `guarantee_snapshot`. |
| 4 | `AgencyController.getUpgradeStatus` | `getTypeHistory()` đổi `"PENDING"` thành `null` làm controller trả sai `upgradeStatus = "REJECTED"` cho yêu cầu đang chờ duyệt. | Chuyển sang `agencyService.getTypeSwitchStatus(agencyId)` đọc trực tiếp từ cột `status` (fallback tương thích dữ liệu cũ). |
| 5 | `ProfileScreen.tsx` | Chỉ hiện mục nâng cấp cho `RETAIL` và ẩn nút khi trạng thái `REJECTED`. | Thêm lối tắt 2 chiều tới màn hình chuyên biệt `AccountTypeSwitchScreen`, hỗ trợ hủy yêu cầu `PENDING` và gửi lại khi `REJECTED`. |
| 6 | `AuthContext.tsx` (Mobile) | `agencyType` không tự cập nhật sau khi Admin duyệt. | Bổ sung `syncAgencyType(newType)` cập nhật đồng bộ state + `AsyncStorage`. |

---

## 3. Thiết kế Kỹ thuật

### 3.1. Database (`agency_type_change_history`)
Bổ sung các cột:
- `status VARCHAR(20)` (`PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`)
- `direction VARCHAR(20)` (`UPGRADE`, `DOWNGRADE`)
- `request_reason TEXT`
- `reject_reason TEXT`
- `requested_by_name VARCHAR(100)`
- `reviewed_by BIGINT`, `reviewed_by_name VARCHAR(100)`, `reviewed_at TIMESTAMP`
- `debt_snapshot DOUBLE PRECISION`, `guarantee_snapshot DOUBLE PRECISION`

### 3.2. Backend API
- **Đại lý (`AgencyController`)**:
  - `GET /api/agencies/me/upgrade-status`: Trả về `type`, `upgradeStatus`, `pendingRequest`, `lastRejectedRequest`, `impactSummary` (`totalDebt`, `guaranteeBalance`, `estimatedOffsetAmount`, `remainingDebtAfterOffset`, `activeOrderCount`, `activeRebateProgramCount`), `history`.
  - `POST /api/agencies/me/type-change-request`: Gửi yêu cầu 2 chiều (`targetType`, `agreedToTerms`, `termsVersion`, `requestReason`). Chặn `isStaff`.
  - `DELETE /api/agencies/me/type-change-request/{historyId}`: Chủ đại lý tự hủy yêu cầu `PENDING`.
- **Điều khoản (`UpgradeTermsController`)**:
  - `GET /api/terms/customer-upgrade` & `PUT /api/admin/terms/customer-upgrade`
  - `GET /api/terms/customer-downgrade` & `PUT /api/admin/terms/customer-downgrade`
- **Admin (`AdminAgencyUpgradeController`)**:
  - `GET /api/admin/agencies/upgrade-requests`: Trả thêm `direction`, `requestReason`, `rejectReason`, `debtSnapshot`, `guaranteeSnapshot`, và dữ liệu thời gian thực `currentDebt`, `currentGuaranteeBalance`, `remainingDebtAfterOffset`.
  - `PUT /api/admin/agencies/{historyId}/approve-upgrade`: Xét duyệt 2 chiều; với `WHOLESALE → RETAIL` tự động cấn trừ TBL và chỉ cho duyệt khi dư nợ sau cấn trừ = 0.
  - `POST /api/admin/agencies/{agencyId}/offset-guarantee-all`: Cho phép Admin chủ động kích hoạt cấn trừ toàn bộ TBL vào công nợ.

### 3.3. Mobile UI (`AccountTypeSwitchScreen`)
- Hiển thị loại tài khoản hiện tại (`Khách lẻ` / `Khách sỉ`) & trạng thái yêu cầu hiện hành (`Chờ duyệt` kèm nút **Hủy yêu cầu**, hoặc `Từ chối` kèm lý do và nút **Gửi lại**).
- **Chiều `RETAIL → WHOLESALE`**: Bảng quyền lợi Khách sỉ + form ghi chú + đọc & đồng ý điều khoản Bán sỉ.
- **Chiều `WHOLESALE → RETAIL`**: Bảng đối chiếu tài chính (Tổng công nợ, Tiền bảo lãnh, Dự kiến cấn trừ TBL, Dư nợ còn lại sau cấn trừ TBL), cảnh báo rõ rằng Admin chỉ duyệt sau khi cấn trừ hết nợ, thông tin đơn đang xử lý & chiết khấu đang tích lũy, form nhập lý do + đọc & đồng ý điều khoản chuyển đổi.
- **Timeline lịch sử chuyển đổi** chi tiết.
- Đồng bộ tức thì `AuthContext.syncAgencyType(...)` khi phát hiện Admin đã duyệt.

### 3.4. Admin Web (`/admin/customer-upgrade`)
- Bộ lọc theo chiều (`Tất cả` / `Lên Sỉ` / `Về Lẻ`) và trạng thái.
- Modal xét duyệt hiển thị đầy đủ lý do của đại lý, đối chiếu Công nợ vs Tiền bảo lãnh, nút **"Cấn trừ TBL vào nợ"** (nếu có nợ & có TBL), và khóa/cảnh báo nút Phê duyệt nếu sau khi cấn trừ TBL vẫn còn dư nợ > 0.
