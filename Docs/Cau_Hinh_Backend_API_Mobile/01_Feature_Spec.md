# 01. ĐẶC TẢ THIẾT KẾ TÍNH NĂNG: CẤU HÌNH ĐỊA CHỈ BACKEND API TRÊN MOBILE

> **Phụ trách:** `PM_Agent`  
> **Thư mục tính năng:** `Docs/Cau_Hinh_Backend_API_Mobile/`  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval)  
> **Phạm vi tác động:** Mobile App (Expo React Native) — Màn hình Đăng nhập (`LoginScreen`), Đăng ký (`RegisterScreen`), và tầng gọi API (`client.ts`, `App.tsx`)

---

## 1. Mục tiêu & Bối cảnh nghiệp vụ (Objectives)

Hiện tại, ứng dụng Mobile đang hardcode cố định hằng số `API_BASE` trong `mobile/src/api/client.ts` (ví dụ `http://192.168.1.105:8080` hoặc URL Cloudflare Tunnel `https://xxx.trycloudflare.com`). Mỗi khi đổi mạng LAN, khởi động lại Cloudflare Tunnel/ngrok, hoặc chuyển giữa môi trường Local / Staging / Production, lập trình viên hoặc người kiểm thử phải sửa trực tiếp mã nguồn và reload/build lại ứng dụng.

**Mục tiêu tính năng:**
1. Cho phép người dùng (Dev, QA, Tester, Đại lý thử nghiệm) **nhập trực tiếp hoặc chọn nhanh địa chỉ Backend API** ngay trên giao diện **Đăng nhập (`LoginScreen`)** và **Đăng ký (`RegisterScreen`)**.
2. Lưu bền vững (persist) địa chỉ Backend đang chọn và danh sách các địa chỉ đã lưu trên thiết bị (`AsyncStorage`), tự động khôi phục mỗi khi mở lại ứng dụng.
3. Cung cấp chức năng **Kiểm tra kết nối (Test Connection / Ping)** để xác nhận địa chỉ Backend hoạt động trước khi Đăng nhập / Đăng ký.
4. Tự động áp dụng ngay lập tức cho toàn bộ API call, tải ảnh (`resolveImageUrl`) và upload file (`uploadApi`) mà không cần khởi động lại app.

---

## 2. Phân tích tác động (Impact Analysis)

| Khu vực / Module | Mức độ tác động | Chi tiết ảnh hưởng |
| :--- | :---: | :--- |
| **Mobile API Client** (`api/client.ts`, `agency.ts`, `upload.ts`, `utils.ts`) | **Cao** | Đổi từ hằng số tĩnh `API_BASE` sang truy xuất động `getApiBase()` đọc từ state bộ nhớ đồng bộ với `AsyncStorage`. |
| **Mobile App Bootstrap** (`App.tsx`, `AuthContext.tsx`) | **Trung bình** | Phải nạp `api_base_url` từ `AsyncStorage` **trước khi** `AuthContext` gọi `userApi.getMe()` khi khởi động app. |
| **Mobile Auth UI** (`LoginScreen.tsx`, `RegisterScreen.tsx`) | **Trung bình** | Thêm nút/thanh truy cập nhanh cấu hình máy chủ (hiển thị rút gọn server hiện tại) và Modal cấu hình chung (`ServerConfigModal`). |
| **RegisterScreen Auto-Reload** | **Trung bình** | `RegisterScreen` tự động gọi API lấy danh mục & tỉnh/thành khi mở màn hình. Khi đổi Backend API ngay tại màn Đăng ký, phải tự động tải lại danh mục, tỉnh/thành và xóa cache phường/xã. |
| **Backend (Spring Boot) & Database** | **Không** | Không thay đổi Database hay tạo API mới. Tận dụng endpoint public sẵn có (`GET /api/config/registration-category-level`) để kiểm tra kết nối. |
| **Web Admin (Next.js)** | **Không** | Không bị ảnh hưởng. |

---

## 3. User Stories & Tiêu chí nghiệm thu (Acceptance Criteria)

### US-01: Truy cập cấu hình máy chủ từ màn Đăng nhập & Đăng ký
- **Là** người dùng/tester đang ở màn hình **Đăng nhập** hoặc **Đăng ký**,
- **Tôi muốn** nhìn thấy trạng thái/địa chỉ Backend hiện tại và bấm mở bảng cấu hình nhanh,
- **Để** biết app đang kết nối tới server nào và có thể đổi ngay khi cần.
- **Tiêu chí nghiệm thu:**
  - Có nút/chip cấu hình máy chủ rõ ràng nhưng gọn gàng (không phá vỡ bố cục form Đăng nhập/Đăng ký).
  - Hiển thị tên hoặc domain rút gọn của Backend đang kết nối (VD: `trycloudflare.com` hoặc `192.168.1.105:8080`).

### US-02: Chọn nhanh từ danh sách máy chủ có sẵn (Presets) & lịch sử đã lưu
- **Là** người dùng,
- **Tôi muốn** chọn 1 địa chỉ Backend có sẵn từ danh sách (Mặc định, Local LAN, Emulator, hoặc các URL đã từng lưu trước đó),
- **Để** chuyển đổi nhanh giữa các môi trường chỉ bằng 1 chạm.
- **Tiêu chí nghiệm thu:**
  - Hiển thị danh sách **Máy chủ gợi ý (Presets)** và **Đã lưu gần đây (Custom Saved URLs)**.
  - Mục đang được kích hoạt có dấu chọn nổi bật (`active`).
  - Cho phép xóa các URL tùy chỉnh do người dùng tự thêm (không cho xóa Preset hệ thống).

### US-03: Nhập mới địa chỉ Backend API tùy chỉnh
- **Là** người dùng dùng Cloudflare Tunnel / ngrok / IP mới,
- **Tôi muốn** dán/nhập URL Backend bất kỳ (kèm tên gợi nhớ tùy chọn) và lưu lại,
- **Để** kết nối được tới server thử nghiệm mới ngay lập tức.
- **Tiêu chí nghiệm thu:**
  - Tự động chuẩn hóa URL: cắt khoảng trắng đầu/cuối, xóa dấu `/` ở cuối (`https://abc.com/` $\rightarrow$ `https://abc.com`).
  - Kiểm tra hợp lệ: bắt buộc bắt đầu bằng `http://` hoặc `https://` và có hostname hợp lệ; báo lỗi rõ ràng nếu nhập sai định dạng.
  - Nếu người dùng lưu URL mới chưa có trong danh sách, tự động thêm vào danh sách **Đã lưu** (giới hạn tối đa 10 mục gần nhất).

### US-04: Kiểm tra kết nối (Test Connection)
- **Là** người dùng,
- **Tôi muốn** bấm nút **"Kiểm tra kết nối"** trước khi lưu,
- **Để** chắc chắn URL vừa nhập/chọn đang sống và trỏ đúng Backend TMDT (không bị lỗi Cloudflare 530/502 hay timeout).
- **Tiêu chí nghiệm thu:**
  - Hiển thị trạng thái đang kiểm tra (spinner).
  - Timeout sau 6 giây nếu không phản hồi.
  - Thành công: hiển thị xanh kèm độ trễ (VD: `Kết nối thành công (125 ms)`).
  - Thất bại: hiển thị đỏ kèm nguyên nhân cụ thể (Timeout / Lỗi mạng / HTTP 502-530 Tunnel đã tắt / Không đúng API Backend).

### US-05: Khôi phục mặc định & Đồng bộ tức thì
- **Là** người dùng,
- **Tôi muốn** bấm **"Khôi phục mặc định"** để quay về địa chỉ mặc định của app, và mọi thay đổi phải có hiệu lực ngay mà không cần tắt app mở lại.
- **Tiêu chí nghiệm thu:**
  - Đổi URL ở `LoginScreen` rồi chuyển sang `RegisterScreen` (hoặc ngược lại) vẫn giữ đồng bộ 100%.
  - Đổi URL tại `RegisterScreen` tự động tải lại danh sách Tỉnh/Thành và Danh mục đăng ký từ server mới.
  - Đóng app mở lại vẫn giữ nguyên địa chỉ Backend đã chọn.

---

## 4. Quy tắc nghiệp vụ & Edge Cases

1. **Chuẩn hóa URL đầu vào:**
   - Trim whitespace ở 2 đầu.
   - Bỏ toàn bộ ký tự `/` dư ở cuối URL (VD: `http://192.168.1.105:8080///` $\rightarrow$ `http://192.168.1.105:8080`).
   - Từ chối URL rỗng, URL không có `http://` hoặc `https://`, hoặc chứa khoảng trắng bên trong.
2. **Xử lý khi Tunnel hết hạn / Mạng lỗi lúc khởi động:**
   - Nếu URL đã lưu trước đó bị chết khi mở lại app, `AuthProvider` không bị treo (nhờ `try/catch` hiện có) và trả về `LoginScreen`, nơi người dùng có thể đổi ngay URL mới.
3. **Đổi URL khi đang ở màn Đăng ký (`RegisterScreen`):**
   - Xóa `wardCacheRef` (cache phường/xã theo mã tỉnh), reset danh sách tỉnh/danh mục nếu server cũ lỗi, và gọi lại `getCurrentProvinces()` + `fetchCategories()` theo URL mới.
4. **Tính tương thích khi hiển thị ảnh (`resolveImageUrl`):**
   - Các đường dẫn ảnh tương đối (`/uploads/...`) phải ghép với `getApiBase()` tại thời điểm render thay vì ghép với hằng số cũ.
5. **Trùng lặp URL trong danh sách đã lưu:**
   - Nếu nhập URL trùng với một Preset hoặc mục đã lưu (so sánh không phân biệt chữ hoa/thường phần scheme+host, đã bỏ `/` cuối), cập nhật tên nhãn (nếu có) và đưa lên đầu thay vì tạo bản sao trùng lặp.

---

## 5. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

- **Liên kết Module khác:**
  - `mobile/src/api/client.ts`: Trung tâm quản lý `fetchJSON` và trạng thái runtime `currentApiBase`.
  - `mobile/src/api/agency.ts`, `mobile/src/api/upload.ts`, `mobile/src/utils.ts`: Tiêu thụ `getApiBase()` thay cho hằng số tĩnh.
  - `mobile/src/context/AuthContext.tsx`: Chờ `ApiConfigProvider` khởi tạo xong địa chỉ API rồi mới khôi phục phiên đăng nhập (`loadStoredAuth`).
  - `mobile/src/screens/auth/LoginScreen.tsx` & `RegisterScreen.tsx`: Tích hợp UI chọn/nhập Backend API.
- **Liên kết API:**
  - Tái sử dụng endpoint public sẵn có trên Backend (đã khai báo `permitAll()` trong `WebSecurityConfig.java`):
    - `GET /api/config/registration-category-level` — dùng làm Health Check / Ping kiểm tra kết nối Backend.
- **Liên kết Database Schema:**
  - Không thay đổi Database PostgreSQL phía Backend.
  - Lưu trữ cục bộ trên thiết bị Mobile bằng `AsyncStorage`:
    - Key `app_api_base_url`: Chuỗi URL Backend đang chọn.
    - Key `app_saved_api_urls`: Mảng JSON các cấu hình máy chủ người dùng tự lưu (`{ id, label, url, updatedAt }[]`).
- **Dữ liệu đầu ra (Output Data / Events):**
  - Context reactive `apiBase` phát tín hiệu cập nhật cho các màn hình đăng ký lắng nghe (`LoginScreen`, `RegisterScreen`).
  - Toàn bộ HTTP requests (`fetchJSON`, `fetch`, `FileSystem.uploadAsync`) và URL media (`resolveImageUrl`) ngay lập tức sử dụng `apiBase` mới.
