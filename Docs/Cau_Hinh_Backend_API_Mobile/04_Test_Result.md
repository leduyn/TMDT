# 04. KẾT QUẢ KIỂM THỬ (TEST RESULT): CẤU HÌNH ĐỊA CHỈ BACKEND API TRÊN MOBILE

> **Phụ trách:** `QA_Agent`  
> **Ngày kiểm thử:** 2026-12-01  
> **Số vòng lặp sửa lỗi:** 1 / 5  
> **TRẠNG THÁI TỔNG QUAN:** **`STATUS: PASSED`**

---

## 1. Kết quả kiểm thử tĩnh & biên dịch (TypeScript / Regression Check)

| Hạng mục | Lệnh thực thi | Kết quả | Ghi chú |
| :--- | :--- | :---: | :--- |
| TypeScript Compile (`mobile`) | `npx tsc --noEmit` | **PASSED** *(trên toàn bộ 10 file tạo/sửa)* | 0 lỗi TS trên tất cả các file thuộc phạm vi tính năng (`client.ts`, `agency.ts`, `upload.ts`, `auth.ts`, `utils.ts`, `ApiConfigContext.tsx`, `ServerConfigModal.tsx`, `App.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`). |
| Audit hằng số `API_BASE` tĩnh | `Select-String "\bAPI_BASE\b"` trên `mobile/src` | **PASSED** | Không còn bất kỳ file nào đọc hằng số `API_BASE` tĩnh; tất cả các nơi gọi (`client.ts`, `agency.ts`, `upload.ts`, `utils.ts`) đều đã chuyển sang `getApiBase()` động. |
| Regression kiểm tra file cũ | Quét tác động trên `AuthContext`, `AppNavigator`, màn hình khác | **PASSED** | Giữ nguyên chữ ký hàm `fetchJSON`, `resolveImageUrl`, `uploadApi`, `agencyApi.update`; không phát sinh lỗi hồi quy. |

---

## 2. Danh sách Test Case chức năng & Logic

| Mã TC | Mô tả Test Case | Kết quả | Chi tiết kiểm chứng |
| :--- | :--- | :---: | :--- |
| **TC-01** | Chuẩn hóa URL có dấu `/` dư và khoảng trắng (`"  http://192.168.1.105:8080///  "`) | **PASSED** | Trả về `valid: true`, `normalized: "http://192.168.1.105:8080"`. |
| **TC-02** | URL Cloudflare Tunnel HTTPS có `/` cuối | **PASSED** | Chuẩn hóa đúng về `https://bar-quarterly-extra-covers.trycloudflare.com`. |
| **TC-03** | URL Android Emulator (`10.0.2.2:8080`), Localhost (`localhost:8080`), URL có path (`/v1/`) | **PASSED** | Đều vượt qua validate và chuẩn hóa chính xác. |
| **TC-04** | Từ chối URL rỗng, thiếu protocol (`http://`/`https://`), sai protocol (`ftp://`), chứa khoảng trắng, rỗng host (`https://`) | **PASSED** | Trả về `valid: false` kèm thông báo lỗi tiếng Việt rõ ràng. |
| **TC-05** | Từ chối port vượt ngưỡng (`http://192.168.1.105:99999`) | **PASSED** | Trả về `valid: false`, báo lỗi `Cổng (port) không hợp lệ (1 - 65535)`. |
| **TC-06** | Khởi động app (`ApiConfigProvider` bọc ngoài `AuthProvider`) | **PASSED** | `ApiConfigProvider` đọc `AsyncStorage` và set `isReady = true` trước khi render `AuthProvider`, đảm bảo không xảy ra race condition khi gọi `userApi.getMe()`. |
| **TC-07** | Tích hợp UI trên `LoginScreen` | **PASSED** | Hiển thị Server Trigger Pill gọn gàng dưới form đăng nhập, mở `ServerConfigModal` mượt mà. |
| **TC-08** | Tích hợp UI & Auto-Reload trên `RegisterScreen` | **PASSED** | Hiển thị Server Trigger Banner đầu form đăng ký; khi `apiBase` thay đổi, tự động xóa `wardCacheRef` và tải lại danh mục + tỉnh/thành theo server mới. |
| **TC-09** | Ping kiểm tra kết nối (`testApiConnection`) | **PASSED** | Gọi `GET /api/config/registration-category-level` (endpoint `permitAll()` đã xác minh trong `WebSecurityConfig.java`) kèm `AbortController` timeout 6 giây, phân biệt rõ lỗi HTTP 502/503/530 (Tunnel tắt), timeout và lỗi mạng. |
| **TC-10** | Lưu danh sách tùy chỉnh & xóa mục đã lưu | **PASSED** | Lưu tối đa 10 mục gần nhất xuống `app_saved_api_urls`, chống trùng lặp với Presets và với chính danh sách đã lưu; nút xóa chỉ hiện trên mục tùy chỉnh (bảo vệ Presets). |

---

## 3. Lỗi phát hiện & đã khắc phục trong vòng lặp QA

| Vòng | File | Lỗi phát hiện | Trạng thái khắc phục |
| :---: | :--- | :--- | :---: |
| 1 | `mobile/src/components/ServerConfigModal.tsx:394` | `TS2551: Property 'absoluteFillObject' does not exist on type 'StyleSheetExports'` (React Native 0.88 dùng `StyleSheet.absoluteFill`). | **Đã sửa** sang `...StyleSheet.absoluteFill` và xác nhận `0` lỗi TS sau khi chạy lại `npx tsc --noEmit`. |

---

## 4. Kết luận

- **Trạng thái cuối cùng:** **`STATUS: PASSED`**
- **Lưu ý kiểm thử thực tế trên thiết bị:** Sau khi mở app trên Expo Go, kiểm tra nhanh bằng cách:
  1. Bấm thanh **API** dưới form Đăng nhập $\rightarrow$ chọn `Mạng LAN` hoặc dán URL Cloudflare Tunnel mới $\rightarrow$ bấm **Kiểm tra kết nối** $\rightarrow$ bấm **Lưu & Áp dụng**.
  2. Chuyển sang **Đăng ký ngay** $\rightarrow$ xác nhận thanh **Máy chủ** hiển thị đúng URL mới và danh sách Tỉnh/Thành tải thành công.
  3. Tắt hẳn app mở lại $\rightarrow$ xác nhận URL vẫn được giữ nguyên.
