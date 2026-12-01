# QUY TRÌNH HỆ THỐNG MULTI-AGENT (7 AI AGENTS)

Hệ thống được thiết lập để quản trị toàn diện quy trình phát triển tính năng, nâng cấp, sửa lỗi và vận hành dự án TMDT (B2B/B2C E-commerce).

---

## 1. DANH SÁCH 7 AGENT & PHÂN BỔ MODEL (GOOGLE AI PRO)

| STT | Agent | Định danh | Model & Thinking | Vai trò chính | Output / Quyền hạn |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Orchestrator** | `Manager_Agent` | Orchestrator / Gemini 4 Hydrogen *(Medium)* | Điều phối luồng, quản lý thư mục `Docs/`, phân loại yêu cầu điều chỉnh (Triage), quản trị điểm dừng kiểm duyệt (Approval Gate). | Điều phối toàn hệ thống |
| 2 | **Product Manager** | `PM_Agent` | Gemini 4 Neon *(High)* | Tiếp nhận yêu cầu, phân tích tác động (Impact Analysis), lập đặc tả tính năng. | `Docs/<Ten_Tinh_Nang>/01_Feature_Spec.md` |
| 3 | **System Architect** | `Architect_Agent` | Claude Opus 5.5 (thinking) *(High)*<br>*(Dự phòng: Gemini 4 Carbon)* | Thiết kế kiến trúc kỹ thuật (DB Schema, API, Data Flow, liên kết module). | `Docs/<Ten_Tinh_Nang>/02_Architecture_Design.md` |
| 4 | **UI/UX Designer** | `Designer_Agent` | Gemini 4 Neon *(Medium)* | *[Kích hoạt thông minh khi có UI]*: Quét Design System, Tailwind CSS, thiết kế Wireframe, UI states & binding. | `Docs/<Ten_Tinh_Nang>/03_UI_UX_Spec.md` |
| 5 | **Lead Developer** | `Coder_Agent` | Claude Sonnet 5.5 (thinking) *(Medium)* | Viết và sửa mã nguồn Backend (Spring Boot), Frontend (Next.js), Mobile (React Native) sau khi được duyệt. | Codebase, File Read/Write, Terminal |
| 6 | **QA & Tester** | `QA_Agent` | Gemini 4 Carbon *(High)* | Viết test, kiểm tra logic/UI, chạy Regression Test chống lỗi dây chuyền. | `Docs/<Ten_Tinh_Nang>/04_Test_Result.md` (`STATUS: PASSED/FAILED`) |
| 7 | **DevOps Engineer** | `DevOps_Agent` | Gemini 4 Hydrogen *(Low)* | Chỉ chạy khi `QA: PASSED`. Kiểm tra build, Docker, CI/CD, migration DB, deploy. | Packaging, Build, Deployment |

---

## 2. QUY CHUẨN THƯ MỤC VÀ TÀI LIỆU (`Docs/`)

Mỗi tính năng được quản lý độc lập bên trong thư mục:
`Docs/<Ten_Tinh_Nang>/` (Tên không dấu, viết hoa chữ cái đầu mỗi từ, nối bằng gạch dưới `_`).

### 4 File chuẩn bắt buộc:
1. **`01_Feature_Spec.md`**: Mô tả thiết kế tính năng (Mục tiêu, nghiệp vụ, user stories, quy tắc tính toán, edge cases).
2. **`02_Architecture_Design.md`**: Thiết kế kiến trúc (Data flow, DB Schema, API Endpoints, files tạo/sửa).
3. **`03_UI_UX_Spec.md`**: Đặc tả giao diện (Wireframe, Component spec, Loading/Empty/Error states, data binding). *(Bỏ qua nếu thuần backend)*.
4. **`04_Test_Result.md`**: Kết quả kiểm thử (Test cases, Regression test, lỗi phát hiện, `STATUS: PASSED` hoặc `STATUS: FAILED`).

### Bắt buộc có mục: "Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)"
- **Liên kết Module khác**: Các service/module liên quan trong dự án (Order, Credit, Agency, Inventory, Product...).
- **Liên kết API**: Method, Endpoint, Request Payload, Response format.
- **Liên kết Database Schema**: Bảng mới, cột mới, Foreign Keys, Index.
- **Dữ liệu đầu ra**: Dữ liệu phản hồi UI, dữ liệu lưu DB, Events/Webhooks/Notifications.

---

## 3. QUY TRÌNH VẬN HÀNH & CƠ CHẾ PHÂN LOẠI ĐIỀU CHỈNH (TRIAGE)

### Quy trình chuẩn:
- **Bước 0: Quét hiện trạng (Indexing)**: Rà soát Tech Stack, modules, style UI (không sửa code).
- **Bước 1: Tiếp nhận & Lập Spec**: `Manager_Agent` khởi tạo thư mục -> `PM_Agent` viết `01_Feature_Spec.md`.
- **Bước 2: Thiết kế Kiến trúc & UI**: `Architect_Agent` viết `02_Architecture_Design.md` -> `Designer_Agent` viết `03_UI_UX_Spec.md` (nếu có UI).
- **Bước 3: HUMAN APPROVAL GATE**: `Manager_Agent` trình bày tóm tắt cho người dùng. Dừng toàn bộ chờ phản hồi.
  - Người dùng bấm **Approve** -> Chuyển Bước 4.
  - Người dùng yêu cầu điều chỉnh -> Kích hoạt cơ chế phân loại (Triage).
- **Bước 4: Coding**: `Coder_Agent` lập trình theo đúng spec được duyệt.
- **Bước 5: Testing**: `QA_Agent` chạy test + regression test, xuất `04_Test_Result.md`. Nếu lỗi trả về `Coder_Agent` sửa (tối đa 5 vòng lặp).
- **Bước 6: Deploy**: `DevOps_Agent` build và triển khai khi QA xác nhận `PASSED`.

### Cơ chế phân loại điều chỉnh (Change Request Triage):
1. **Nhánh A — [MAJOR CHANGE] (Thay đổi lớn / Nâng cấp mở rộng):**
   - Đổi luồng nghiệp vụ, mở rộng tính năng, đổi Schema DB hoặc liên kết module.
   - Luồng: `PM_Agent` (cập nhật 01) -> `Architect/Designer` (cập nhật 02, 03) -> **Quay lại Bước 3 chờ người dùng Approve**.
2. **Nhánh B — [MINOR CHANGE] (Thay đổi nhỏ):**
   - Tinh chỉnh UI/màu sắc/bố cục, thêm bớt field đơn giản, tinh chỉnh logic cục bộ.
   - Luồng: `Architect/Designer` cập nhật trực tiếp 02/03 -> Gửi lệnh ngay sang `Coder_Agent` code -> Bước 5 (QA Test).
3. **Nhánh C — [BUG FIX] (Sửa lỗi):**
   - Báo lỗi chức năng, crash, sai lệch dữ liệu so với thiết kế đã duyệt.
   - Luồng: `Manager_Agent` khoanh vùng nguyên nhân -> Gửi trực tiếp sang `Coder_Agent` fix ngay -> Bước 5 (QA Test).
