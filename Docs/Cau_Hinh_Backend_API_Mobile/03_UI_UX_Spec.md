# 03. ĐẶC TẢ GIAO DIỆN (UI/UX SPEC): CẤU HÌNH ĐỊA CHỈ BACKEND API TRÊN MOBILE

> **Phụ trách:** `Designer_Agent`  
> **Đồng bộ Design System:** `mobile/src/theme/index.ts` (`Colors`, `Spacing`, `BorderRadius`, `FontSize`, `FontWeight`, `Shadow`) & `Ionicons`  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval)

---

## 1. Luồng trải nghiệm người dùng (User Flow)

1. Người dùng mở ứng dụng $\rightarrow$ vào màn **`LoginScreen`** (hoặc bấm sang **`RegisterScreen`**).
2. Ngay trên màn hình luôn hiển thị **Server Trigger Pill** cho biết địa chỉ Backend đang kết nối (rút gọn dễ đọc, VD: `bar-quarterly...trycloudflare.com` hoặc `192.168.1.105:8080`).
3. Người dùng chạm vào **Server Trigger Pill** $\rightarrow$ mở **`ServerConfigModal`** (Bottom Sheet trượt mượt từ dưới lên).
4. Trong Modal, người dùng có 2 cách nhanh:
   - **Chọn nhanh (1 chạm):** Chạm vào một mục trong danh sách **Đã lưu gần đây** hoặc **Máy chủ gợi ý (Presets)** $\rightarrow$ URL tự điền vào ô nhập và hiển thị trạng thái chọn.
   - **Nhập mới:** Dán hoặc gõ URL Backend mới (kèm tên gợi nhớ tùy chọn).
5. *(Khuyên dùng)* Chạm **"Kiểm tra kết nối"** $\rightarrow$ hệ thống ping Backend và hiện kết quả ngay tại chỗ (xanh kèm độ trễ `ms` hoặc đỏ kèm lý do lỗi).
6. Chạm **"Lưu & Áp dụng"** $\rightarrow$ validate URL $\rightarrow$ lưu bền vững xuống `AsyncStorage` $\rightarrow$ đóng Modal $\rightarrow$ cập nhật Pill hiển thị ngay lập tức (nếu đang ở `RegisterScreen`, tự động tải lại Tỉnh/Thành và Danh mục đăng ký).

---

## 2. Wireframe bố cục (ASCII / Markdown)

### 2.1. Điểm kích hoạt trên `LoginScreen`

```text
+---------------------------------------------------+
|  (Nền LinearGradient #1a365d -> #002045 -> #0A192F)|
|                    [ Logo TMDT ]                  |
|                        TMDT                       |
|         Hệ thống quản lý bán hàng thông minh      |
|                                                   |
|  +---------------------------------------------+  |
|  |  Đăng nhập                                  |  |
|  |  Chào mừng bạn quay trở lại                 |  |
|  |  [ Tên đăng nhập ]  [ Số điện thoại ]       |  |
|  |  [ 👤 Tên đăng nhập                     ]   |  |
|  |  [ 🔒 Mật khẩu                       👁 ]   |  |
|  |                              Quên mật khẩu? |  |
|  |  [           Đăng nhập  ->              ]   |  |
|  |       Chưa có tài khoản? Đăng ký ngay       |  |
|  +---------------------------------------------+  |
|                                                   |
|     +---------------------------------------+     |
|     | 🖥 API: 192.168.1.105:8080     [Đổi ⚙] |     |  <-- Server Trigger Pill (Glass Dark)
|     +---------------------------------------+     |
+---------------------------------------------------+
```

### 2.2. Điểm kích hoạt trên `RegisterScreen`

```text
+---------------------------------------------------+
|  (Nền trắng #FFFFFF, ScrollView)                  |
|                                                   |
|  +---------------------------------------------+  |
|  | 🖥 Máy chủ: bar-quarterly...cloudflare  [Đổi]|  |  <-- Server Trigger Banner (Colors.primarySoft)
|  +---------------------------------------------+  |
|                                                   |
|                  Đăng ký đại lý                   |
|                                                   |
|  Mã khách hàng *                                  |
|  [ Nhập mã khách hàng                         ]   |
|  Mã số thuế (Tự động tra cứu)                     |
|  [ Nhập MST (10 hoặc 13 số)  ]  [ 🔍 Tra cứu ]    |
|  ...                                              |
+---------------------------------------------------+
```

### 2.3. Giao diện `ServerConfigModal` (Bottom Sheet dùng chung)

```text
+===================================================+
|  (Backdrop overlay rgba(15, 23, 42, 0.5))         |
|  +---------------------------------------------+  |
|  | 🖥 Cấu hình Backend API                  [✕] |  |
|  | Chọn máy chủ có sẵn hoặc nhập địa chỉ mới   |  |
|  +---------------------------------------------+  |
|  | ĐỊA CHỈ BACKEND API *                       |  |
|  | +-----------------------------------------+ |  |
|  | | 🌐 https://xxx.trycloudflare.com    [✕] | |  |  <-- Input URL + nút Clear nhanh
|  | +-----------------------------------------+ |  |
|  | [!] Lỗi validate (chỉ hiện khi sai format)  |  |
|  |                                             |  |
|  | TÊN GỢI NHỚ (TÙY CHỌN)                      |  |
|  | +-----------------------------------------+ |  |
|  | | 🏷 VD: Tunnel máy văn phòng             | |  |
|  | +-----------------------------------------+ |  |
|  |                                             |  |
|  | [ 📡 Kiểm tra kết nối ]                     |  |
|  | +-----------------------------------------+ |  |
|  | | ✔ Kết nối thành công (128 ms)           | |  |  <-- Banner kết quả Ping (Xanh / Đỏ)
|  | +-----------------------------------------+ |  |
|  |                                             |  |
|  | ĐÃ LƯU GẦN ĐÂY (tối đa 10)                  |  |
|  | +-----------------------------------------+ |  |
|  | | (●) Tunnel văn phòng                [🗑] | |  |
|  | |     https://abc.trycloudflare.com       | |  |
|  | +-----------------------------------------+ |  |
|  |                                             |  |
|  | MÁY CHỦ GỢI Ý (PRESETS)                     |  |
|  | +-----------------------------------------+ |  |
|  | | (○) Mặc định (Tunnel hiện tại)          | |  |
|  | |     https://bar-quarterly...            | |  |
|  | +-----------------------------------------+ |  |
|  | | (○) Mạng LAN (192.168.1.105)            | |  |
|  | |     http://192.168.1.105:8080           | |  |
|  | +-----------------------------------------+ |  |
|  | | (○) Android Emulator                    | |  |
|  | |     http://10.0.2.2:8080                | |  |
|  | +-----------------------------------------+ |  |
|  | | (○) Localhost (iOS Sim / Web)           | |  |
|  | |     http://localhost:8080               | |  |
|  | +-----------------------------------------+ |  |
|  +---------------------------------------------+  |
|  |  [ ↺ Mặc định ]   [    Lưu & Áp dụng    ]  |  |  <-- Sticky Footer
|  +=============================================+  |
+===================================================+
```

---

## 3. Đặc tả Component & Design Tokens

| Thành phần | Token / Style áp dụng từ `mobile/src/theme/index.ts` |
| :--- | :--- |
| **Trigger Pill (`LoginScreen`)** | Nền `rgba(255, 255, 255, 0.14)`, viền `rgba(255, 255, 255, 0.28)`, `BorderRadius.full`, chữ trắng `FontSize.sm`, icon `server-outline` (`#F2994A` / `Colors.accent`), nút nhỏ `Đổi` ở bên phải. |
| **Trigger Banner (`RegisterScreen`)** | Nền `Colors.primarySoft` (`#F0F4FA`), viền `Colors.border` (`#E2E8F0`), `BorderRadius.md`, chữ `Colors.primary`, nút badge `Đổi` màu `Colors.primary` chữ trắng. |
| **Modal Container** | `Modal` (`transparent`, `animationType="slide"`), nền backdrop `Colors.overlay`, sheet nền `Colors.white`, bo góc trên `BorderRadius.xxl` (`24`), `maxHeight: '88%'`, hỗ trợ `KeyboardAvoidingView`. |
| **Input URL & Label** | Nền `Colors.background` (`#f7f9fb`), viền `1.5px` `Colors.border`, bo góc `BorderRadius.md` (`12`), nút clear `close-circle` khi có text. |
| **Server List Item (Idle)** | Nền `Colors.surface`, viền `Colors.border`, bo góc `BorderRadius.md`, radio circle viền `Colors.border`. |
| **Server List Item (Selected)** | Nền `Colors.primarySoft`, viền `Colors.primary`, icon `checkmark-circle` màu `Colors.primary`. |
| **Test Button** | Outline style viền `Colors.info` (`#0284C7`), nền `Colors.infoLight` (`#E0F2FE`), chữ `Colors.info`, icon `pulse-outline`. |
| **Primary CTA (`Lưu & Áp dụng`)** | Nền `Colors.primary` (`#002045`), chữ `Colors.white`, `BorderRadius.md`, `FontWeight.bold`. |
| **Secondary CTA (`Mặc định`)** | Nền `Colors.background`, viền `Colors.border`, chữ `Colors.textSecondary`, icon `refresh-outline`. |

---

## 4. Đặc tả Trạng thái Giao diện (UI States)

| Trạng thái | Hành vi hiển thị |
| :--- | :--- |
| **Default / Initial** | Mở modal tự điền `apiBase` hiện tại vào ô URL input; highlight item trùng khớp trong danh sách Đã lưu hoặc Presets. |
| **Validation Error** | Khi URL rỗng, thiếu `http://`/`https://` hoặc sai định dạng: viền ô input chuyển `Colors.error` (`#E11D48`), hiện dòng lỗi đỏ ngay bên dưới input; chặn không gọi Ping hay Lưu. |
| **Testing Connection (Loading)** | Nút "Kiểm tra kết nối" hiện `ActivityIndicator` + text `"Đang kiểm tra kết nối..."`, disable nút Test & Save tạm thời. |
| **Test Success** | Hiện hộp thông báo nền `Colors.successLight` (`#EAF7EE`), viền `Colors.success`, icon `checkmark-circle`, text: `"Kết nối thành công (128 ms)"`. |
| **Test Failed** | Hiện hộp thông báo nền `Colors.errorLight` (`#FFF0F2`), viền `Colors.error`, icon `alert-circle`, text lỗi cụ thể (Timeout 6s / Tunnel tắt 530 / Lỗi mạng). Vẫn cho phép người dùng bấm **"Lưu & Áp dụng"** nếu họ muốn lưu trước khi bật server. |
| **Empty Saved List** | Khi người dùng chưa từng lưu URL tùy chỉnh nào: ẩn section "Đã lưu gần đây" (chỉ hiện "Máy chủ gợi ý (Presets)") để giao diện gọn tối đa. |
| **Saving** | Disable nút Lưu trong vài mili-giây khi ghi `AsyncStorage`, sau đó tự đóng modal và hiện thông báo/cập nhật pill ngay. |

---

## 5. Ràng buộc dữ liệu (Data Binding)

| Thành phần UI | Nguồn dữ liệu / State | Hành động (Event) |
| :--- | :--- | :--- |
| Text trên Trigger Pill / Banner | `formatDisplayHost(apiBase)` từ `useApiConfig().apiBase` | `onPress` $\rightarrow$ `setServerModalVisible(true)` |
| Ô nhập `Địa chỉ Backend API` | Local state `urlInput` (khởi tạo từ `apiBase`) | `onChangeText` $\rightarrow$ xóa lỗi cũ & reset kết quả ping cũ |
| Ô nhập `Tên gợi nhớ` | Local state `labelInput` | `onChangeText` |
| Nút `Kiểm tra kết nối` | `testing`, `testResult` | `onPress` $\rightarrow$ `validateApiBase(urlInput)` $\rightarrow$ `testConnection(normalized)` |
| Item trong `Đã lưu` / `Presets` | `savedServers`, `presets` từ `useApiConfig()` | `onPress` $\rightarrow$ gán `urlInput = item.url`, `labelInput = item.isPreset ? '' : item.label`, reset `testResult` |
| Nút xóa `🗑` trên mục Đã lưu | `item.id` | `onPress` $\rightarrow$ `removeSavedServer(item.id)` |
| Nút `Mặc định` | `DEFAULT_API_BASE` | `onPress` $\rightarrow$ `resetToDefault()` + cập nhật `urlInput` |
| Nút `Lưu & Áp dụng` | `urlInput`, `labelInput` | `onPress` $\rightarrow$ `validateApiBase` $\rightarrow$ `applyApiBase(normalized, labelInput)` $\rightarrow$ đóng Modal |

---

## 6. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

- **Liên kết Module khác:**
  - `ServerConfigModal` tiêu thụ trực tiếp `useApiConfig()` từ `mobile/src/context/ApiConfigContext.tsx`.
  - Được nhúng vào 2 màn hình auth: `LoginScreen.tsx` và `RegisterScreen.tsx`.
- **Liên kết API:**
  - Nút **"Kiểm tra kết nối"** gọi gián tiếp qua `testConnection(url)` tới `GET {url}/api/config/registration-category-level`.
- **Liên kết Database Schema / Local Storage:**
  - Đọc/ghi `AsyncStorage` thông qua `ApiConfigContext` (`app_api_base_url`, `app_saved_api_urls`). Không tác động Database Backend.
- **Dữ liệu đầu ra (Output Data / Events):**
  - Callback `onApplied?: (newUrl: string) => void` và trạng thái `apiBase` thay đổi trong Context $\rightarrow$ `LoginScreen` / `RegisterScreen` cập nhật hiển thị Pill ngay lập tức; `RegisterScreen` tự động tải lại danh sách tỉnh/thành và danh mục từ Backend mới.
