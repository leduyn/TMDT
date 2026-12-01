# TỔNG QUAN TÀI LIỆU DỰ ÁN TMDT (VINAGO)

Thư mục `Docs/` được tổ chức theo quy chuẩn **Multi-Agent System** phục vụ công tác thiết kế, phát triển, kiểm thử và vận hành hệ thống TMDT.

---

## 📌 QUY TRÌNH & TÀI LIỆU HỆ THỐNG
* 📘 [MULTI_AGENT_WORKFLOW.md](file:///d:/Java%20lean/TMDT/Docs/MULTI_AGENT_WORKFLOW.md): Quy chuẩn vận hành 7 AI Agent, cơ chế phân loại điều chỉnh (Major/Minor/BugFix) và Human Approval Gate.
* 📗 [api_reference.md](file:///d:/Java%20lean/TMDT/Docs/api_reference.md): Tài liệu tham chiếu API tổng thể toàn hệ thống.

---

## 📂 DANH MỤC TÀI LIỆU THEO TÍNH NĂNG & MODULE

### 1. [Chuyen_Doi_Loai_Hinh_Dai_Ly/](file:///d:/Java%20lean/TMDT/Docs/Chuyen_Doi_Loai_Hinh_Dai_Ly/)
*Tính năng chuyển đổi 2 chiều giữa Khách sỉ (Đại lý) và Khách lẻ (B2B ↔ B2C).*
* `mobile_agency_type_switch_plan.md`: Đặc tả quy trình cấn trừ nợ bằng bảo lãnh, phê duyệt của Admin và UI Mobile.

### 2. [Cong_No_Va_Bao_Lanh/](file:///d:/Java%20lean/TMDT/Docs/Cong_No_Va_Bao_Lanh/)
*Quản trị hạn mức công nợ, tiền bảo lãnh (TBL), chu kỳ thanh toán và đối soát nợ.*
* `credit_module_adjustment_plan.md`: Kế hoạch điều chỉnh module công nợ.
* `implementation_congno_plan.md`: Phương án kỹ thuật tính toán và chặn nợ.
* `order_module_credit_alignment_plan.md`: Đồng bộ công nợ với luồng duyệt đơn hàng.
* `stitch-screens/`: Thiết kế giao diện HTML màn hình quản lý công nợ.

### 3. [Chinh_Sach_Ban_Hang_Va_Gia/](file:///d:/Java%20lean/TMDT/Docs/Chinh_Sach_Ban_Hang_Va_Gia/)
*Chính sách bán hàng (CSBH), cơ chế chiết khấu, giá sỉ/lẻ và bậc số lượng.*
* `Thiet_ke_Chinh_sach_Hoa_hong_Gia_ban.md`: Thiết kế chính sách hoa hồng & giá bán.
* `implementation_CSBH_plan.md`: Kế hoạch triển khai CSBH.
* `implementation_product_pricing_detail_plan.md`: Chi tiết phương án định giá sản phẩm.
* `implementation_updatelogic_plan`: Logic tính giá bán buôn/bán lẻ song song.
* `walkthrough_CSBH_v2.md`: Hướng dẫn luồng áp dụng CSBH V2.

### 4. [Chuong_Trinh_Tich_Luy/](file:///d:/Java%20lean/TMDT/Docs/Chuong_Trinh_Tich_Luy/)
*Chương trình tích lũy doanh số / sản lượng định kỳ cho đại lý.*
* `implementation_CTTL_plan`: Kế hoạch kỹ thuật chương trình tích lũy.
* `task.md`: Checklist triển khai các Phase cho module Tích lũy.

### 5. [Don_Hang/](file:///d:/Java%20lean/TMDT/Docs/Don_Hang/)
*Quy trình đặt hàng, xử lý đơn, cập nhật trạng thái và tracking đơn hàng.*
* `implementation_Donhang_plan.md`: Kế hoạch xây dựng luồng đơn hàng.
* `mobile_order_tracking_and_detail_fix_plan.md`: Kế hoạch sửa lỗi hiển thị và tracking đơn trên Mobile.

### 6. [Quan_Ly_Kho_Va_Ton_Kho/](file:///d:/Java%20lean/TMDT/Docs/Quan_Ly_Kho_Va_Ton_Kho/)
*Quản lý danh sách kho, xuất/nhập/tồn kho và cảnh báo tồn an toàn.*
* `warehouse_inventory_management_plan.md`: Kế hoạch module quản lý kho hàng.

### 7. [Chanh_Xe_Va_Van_Chuyen/](file:///d:/Java%20lean/TMDT/Docs/Chanh_Xe_Va_Van_Chuyen/)
*Quản lý nhà vận chuyển, thông tin chành xe và giao nhận theo khu vực.*
* `implementation_chanhxe_plan.md`: Đặc tả kỹ thuật hệ thống quản lý chành xe.

### 8. [Dia_Chi_Va_Khu_Vuc/](file:///d:/Java%20lean/TMDT/Docs/Dia_Chi_Va_Khu_Vuc/)
*Phân vùng địa lý hành chính, đồng bộ OpenStreetMap (OSM) và phân bổ chành xe.*
* `implementation_address_plan`: Phương án chuẩn hóa địa chỉ.
* `implementation_Region_plan`: Phân bổ vùng miền kinh doanh.
* `xu ly dia chi plan.md`: Cơ chế đồng bộ dữ liệu bản đồ OSM theo quận/huyện.

### 9. [San_Pham_Va_Phan_Khuc_Hien_Thi/](file:///d:/Java%20lean/TMDT/Docs/San_Pham_Va_Phan_Khuc_Hien_Thi/)
*Quản lý nhóm sản phẩm, danh mục và phân quyền hiển thị theo đối tượng.*
* `implementation_product_groups_plan.md`: Kế hoạch nhóm sản phẩm.
* `product_visibility_audience_plan.md`: Kế hoạch phân vùng hiển thị sản phẩm (Visibility Audience).

### 10. [Gamification_Va_Xep_Hang/](file:///d:/Java%20lean/TMDT/Docs/Gamification_Va_Xep_Hang/)
*Cơ chế xếp hạng (Đồng, Bạc, Vàng, Kim Cương), bằng khen, danh hiệu và Push Sale.*
* `gamification_engine_simulator.tsx`: Trình mô phỏng logic Gamification Engine.
* `implementation_plan_game`: Phương án tích hợp Engine luật Gamification vào Spring Boot.
* `task_game`: Danh mục task triển khai Gamification.
* `tmdt_push_sale_dev_plan.md`: Kế hoạch phát triển chương trình Push Sale.

### 11. [Menu_Va_Giao_Dien/](file:///d:/Java%20lean/TMDT/Docs/Menu_Va_Giao_Dien/)
*Quản trị menu đa cấp động cho Admin và người dùng.*
* `implementation_MenuSetting_plan`: Kế hoạch cài đặt và phân quyền menu.

### 12. [Huong_Dan_Su_Dung/](file:///d:/Java%20lean/TMDT/Docs/Huong_Dan_Su_Dung/)
*Tài liệu cẩm nang hướng dẫn thao tác dành cho người dùng và đại trị viên.*
* `guild_web_system_plan.md`: Thiết kế hệ thống Guide overlay trên Web.
* `hdsd/`: Hướng dẫn chọn chành xe, đồng bộ địa chỉ OSM.
* `huongdan/`: Cẩm nang sử dụng chung (`Guide.md`).

### 13. [Tai_Lieu_Nghiep_Vu_Goc/](file:///d:/Java%20lean/TMDT/Docs/Tai_Lieu_Nghiep_Vu_Goc/)
*Lưu trữ các file Word/Excel chính sách, tiêu chí gốc từ phía VINAGO.*
* `2026_Thu_Vien_Tieu_Chi_VINAGO_V1.xlsx`
* `VINAGO_Chính sách bán hàng V2.xlsx`
* `VINAGO_Danh_sach_danh_hieu.docx`
* `VINAGO_MoTaChuongTrinhPushSale 19.06.26 (GĐ1) AH.docx`

### 14. [Cau_Hinh_Backend_API_Mobile/](file:///d:/Java%20lean/TMDT/Docs/Cau_Hinh_Backend_API_Mobile/)
*Cho phép nhập hoặc chọn nhanh địa chỉ Backend API ngay trên giao diện Đăng nhập & Đăng ký của Mobile App (kèm kiểm tra kết nối và lưu bền vững).*
* `01_Feature_Spec.md`, `02_Architecture_Design.md`, `03_UI_UX_Spec.md`, `04_Test_Result.md`

### 15. [He_Thong_Thong_Bao_Mobile/](file:///d:/Java%20lean/TMDT/Docs/He_Thong_Thong_Bao_Mobile/)
*Hệ thống gửi thông báo tự động theo 3 luồng (Đăng ký, Đơn hàng, Công nợ), trang Web Admin quản lý & chủ động Push chiến dịch đính kèm Sản phẩm / Danh mục / Khuyến mãi, kèm Expo Push & Notification Detail trên Mobile.*
* `01_Feature_Spec.md`, `02_Architecture_Design.md`, `03_UI_UX_Spec.md`, `04_Test_Result.md`
