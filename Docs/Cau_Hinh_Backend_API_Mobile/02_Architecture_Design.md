# 02. THIẾT KẾ KIẾN TRÚC KỸ THUẬT: CẤU HÌNH ĐỊA CHỈ BACKEND API TRÊN MOBILE

> **Phụ trách:** `Architect_Agent`  
> **Dựa trên:** `Docs/Cau_Hinh_Backend_API_Mobile/01_Feature_Spec.md`  
> **Trạng thái:** Chờ kiểm duyệt (Pending Human Approval)

---

## 1. Kiến trúc tổng thể & Luồng dữ liệu (Architecture & Data Flow)

### 1.1. Sơ đồ luồng khởi động và đổi Backend API

```mermaid
flowchart TD
    A["App khởi động (App.tsx)"] --> B["ApiConfigProvider mount"]
    B --> C["Đọc AsyncStorage:<br/>app_api_base_url & app_saved_api_urls"]
    C --> D["Gọi setApiBase(storedUrl || DEFAULT_API_BASE)"]
    D --> E["isReady = true -> Render AuthProvider"]
    E --> F["AuthProvider.loadStoredAuth()<br/>(dùng đúng URL đã lưu)"]

    G["User ở LoginScreen / RegisterScreen"] --> H["Bấm chip Máy chủ -> Mở ServerConfigModal"]
    H --> I{"Chọn Preset / Đã lưu<br/>hay Nhập URL mới?"}
    I --> J["Chuẩn hóa & Validate URL"]
    J --> K["(Tùy chọn) Bấm Kiểm tra kết nối"]
    K --> L["GET {url}/api/config/registration-category-level<br/>(Timeout 6s via AbortController)"]
    J --> M["Bấm Lưu & Áp dụng"]
    M --> N["Cập nhật bộ nhớ client.ts (setApiBase)<br/>+ Lưu AsyncStorage"]
    N --> O["Cập nhật Context state (apiBase)"]
    O --> P["RegisterScreen lắng nghe apiBase<br/>-> Xóa cache phường/xã & tải lại tỉnh/danh mục"]
```

### 1.2. Thiết kế tầng lõi (`mobile/src/api/client.ts`)

Thay vì `export const API_BASE = '...'` cố định ở thời điểm load module, tách thành biến trạng thái runtime có hàm truy xuất đồng bộ (synchronous getter) để không làm đổi chữ ký hàm (signature) của các hàm đồng bộ như `resolveImageUrl(url)` trong `utils.ts`:

```typescript
export const DEFAULT_API_BASE = 'https://bar-quarterly-extra-covers.trycloudflare.com';
export const API_BASE_STORAGE_KEY = 'app_api_base_url';
export const SAVED_API_URLS_STORAGE_KEY = 'app_saved_api_urls';

let currentApiBase: string = DEFAULT_API_BASE;

export function normalizeApiBase(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export function validateApiBase(rawUrl: string): { valid: boolean; normalized?: string; error?: string } {
  const normalized = normalizeApiBase(rawUrl);
  if (!normalized) return { valid: false, error: 'Vui lòng nhập địa chỉ Backend API' };
  if (/\s/.test(normalized)) return { valid: false, error: 'Địa chỉ không được chứa khoảng trắng' };
  if (!/^https?:\/\/.+/i.test(normalized)) {
    return { valid: false, error: 'Địa chỉ phải bắt đầu bằng http:// hoặc https://' };
  }
  try {
    const parsed = new URL(normalized);
    if (!parsed.hostname) return { valid: false, error: 'Hostname không hợp lệ' };
  } catch {
    return { valid: false, error: 'Định dạng URL không hợp lệ (VD: http://192.168.1.105:8080)' };
  }
  return { valid: true, normalized };
}

export function getApiBase(): string {
  return currentApiBase;
}

export function setApiBase(url: string): string {
  const normalized = normalizeApiBase(url);
  currentApiBase = normalized || DEFAULT_API_BASE;
  return currentApiBase;
}

export async function initApiBase(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(API_BASE_STORAGE_KEY);
    if (stored) {
      const check = validateApiBase(stored);
      if (check.valid && check.normalized) {
        currentApiBase = check.normalized;
        return currentApiBase;
      }
    }
  } catch {
    // Fallback to DEFAULT_API_BASE
  }
  currentApiBase = DEFAULT_API_BASE;
  return currentApiBase;
}
```

- **Giữ tương thích ngược:** Trong `fetchJSON`, dùng `` `${getApiBase()}${path}` ``. Các file khác (`agency.ts`, `upload.ts`, `utils.ts`) chuyển sang gọi `getApiBase()` thay vì đọc `API_BASE` tĩnh.

### 1.3. Cơ chế Kiểm tra kết nối (`testApiConnection`)

Đặt trong `mobile/src/api/client.ts`:
- **Endpoint kiểm tra:** `GET ${normalizedUrl}/api/config/registration-category-level`
  - Endpoint này đã được cấu hình `.permitAll()` tại `WebSecurityConfig.java:88`, không yêu cầu JWT token, chỉ trả về 1 số nguyên nhỏ (payload < 10 bytes).
- **Timeout:** 6.000 ms sử dụng `AbortController` + `setTimeout`.
- **Phân tích kết quả trả về:**
  ```typescript
  export interface ApiConnectionTestResult {
    ok: boolean;
    latencyMs: number;
    status?: number;
    message: string;
  }
  ```
  - `res.ok` (HTTP 200..299): `{ ok: true, latencyMs, status: res.status, message: 'Kết nối thành công' }`
  - HTTP `502` / `503` / `530`: `{ ok: false, latencyMs, status: res.status, message: 'Tunnel/Server không phản hồi hoặc đã ngừng chạy (HTTP ' + res.status + ')' }`
  - `AbortError`: `{ ok: false, latencyMs, message: 'Quá thời gian kết nối (Timeout 6 giây)' }`
  - `TypeError` / Network error: `{ ok: false, latencyMs, message: 'Không thể kết nối tới máy chủ. Kiểm tra lại URL hoặc mạng.' }`

### 1.4. Quản lý State & Persistence (`mobile/src/context/ApiConfigContext.tsx`)

Cung cấp `ApiConfigProvider` bọc **bên ngoài** `AuthProvider` trong `mobile/App.tsx`:

```typescript
export interface SavedApiServer {
  id: string;
  label: string;
  url: string;
  isPreset?: boolean;
  updatedAt?: number;
}

export const PRESET_API_SERVERS: SavedApiServer[] = [
  { id: 'preset-default', label: 'Mặc định (Tunnel hiện tại)', url: DEFAULT_API_BASE, isPreset: true },
  { id: 'preset-lan', label: 'Mạng LAN (192.168.1.105)', url: 'http://192.168.1.105:8080', isPreset: true },
  { id: 'preset-android-emu', label: 'Android Emulator', url: 'http://10.0.2.2:8080', isPreset: true },
  { id: 'preset-localhost', label: 'Localhost (iOS Sim / Web)', url: 'http://localhost:8080', isPreset: true },
];
```

- **State & Methods của `useApiConfig()`:**
  - `apiBase: string` — URL hiện đang kích hoạt.
  - `isReady: boolean` — chỉ render `{children}` sau khi đã đọc xong `AsyncStorage` (tránh race condition với `AuthProvider`).
  - `presets: SavedApiServer[]` — danh sách preset cố định.
  - `savedServers: SavedApiServer[]` — danh sách URL do người dùng tự lưu (tối đa 10 mục, đọc/ghi `app_saved_api_urls`).
  - `applyApiBase(url: string, label?: string): Promise<string>` — validate, gọi `setApiBase`, lưu `app_api_base_url`, tự động thêm/cập nhật vào `savedServers` nếu không trùng preset.
  - `removeSavedServer(id: string): Promise<void>` — xóa một URL khỏi danh sách đã lưu (không ảnh hưởng nếu đang dùng URL khác; nếu xóa đúng URL đang dùng thì vẫn giữ nguyên kết nối hiện tại hoặc tùy chọn chuyển về mặc định).
  - `resetToDefault(): Promise<void>` — khôi phục về `DEFAULT_API_BASE` và cập nhật `AsyncStorage`.
  - `testConnection(url: string): Promise<ApiConnectionTestResult>` — gọi `testApiConnection`.

---

## 2. Liên kết hệ thống & Dữ liệu đầu ra (System Integration & Output)

### 2.1. Liên kết Module khác
| Module / File | Cách tương tác |
| :--- | :--- |
| `mobile/App.tsx` | Bọc `<ApiConfigProvider>` ở lớp ngoài cùng ngay dưới `<SafeAreaProvider>` và trên `<AuthProvider>`. |
| `mobile/src/api/client.ts` | Lưu biến runtime `currentApiBase`, cung cấp `getApiBase()`, `setApiBase()`, `initApiBase()`, `validateApiBase()`, `testApiConnection()`. |
| `mobile/src/api/agency.ts` | Thay `fetch(`${API_BASE}/api/agencies/${id}`, ...)` bằng `fetch(`${getApiBase()}/api/agencies/${id}`, ...)`. |
| `mobile/src/api/upload.ts` | Thay `FileSystem.uploadAsync(`${API_BASE}${endpoint}`, ...)` bằng `FileSystem.uploadAsync(`${getApiBase()}${endpoint}`, ...)`. |
| `mobile/src/api/auth.ts` | Xóa import thừa `API_BASE` (đã dùng qua `fetchJSON`). |
| `mobile/src/utils.ts` | Trong `resolveImageUrl()`, thay `${API_BASE}${path}` bằng `${getApiBase()}${path}`. |
| `mobile/src/screens/auth/LoginScreen.tsx` | Nhúng nút/chip hiển thị server hiện tại + `<ServerConfigModal />`. |
| `mobile/src/screens/auth/RegisterScreen.tsx` | Nhúng nút/chip hiển thị server hiện tại + `<ServerConfigModal />`; theo dõi `apiBase` trong `useEffect` để tự tải lại `categories`, `provinces` và `wardCacheRef.current.clear()` khi server thay đổi. |

### 2.2. Liên kết API
- **API tái sử dụng (không tạo mới, không sửa Backend):**
  - **Method:** `GET`
  - **Endpoint:** `/api/config/registration-category-level`
  - **Auth:** Public (`permitAll()` trong `WebSecurityConfig.java`)
  - **Request Payload:** Không có
  - **Response:** HTTP `200 OK`, body là số nguyên (VD: `2`)

### 2.3. Liên kết Database Schema & Local Storage
- **PostgreSQL Backend:** Không thay đổi.
- **Mobile AsyncStorage Keys:**

| Storage Key | Kiểu dữ liệu | Mô tả | Ví dụ |
| :--- | :--- | :--- | :--- |
| `app_api_base_url` | `string` | Địa chỉ Backend API đang hoạt động | `"https://abc-xyz.trycloudflare.com"` |
| `app_saved_api_urls` | `JSON string` (`SavedApiServer[]`) | Danh sách tối đa 10 địa chỉ tùy chỉnh người dùng đã lưu | `[{"id":"1733...","label":"Tunnel mới","url":"https://abc.trycloudflare.com","updatedAt":1733018400000}]` |

### 2.4. Dữ liệu đầu ra (Output Data / Events)
- **Reactive Context Output:** `apiBase` cập nhật tức thì qua React Context cho toàn bộ cây component con.
- **Runtime API Client Output:** Mọi request tiếp theo tới `/api/auth/signin`, `/api/auth/agency/signin`, `/api/auth/agency/signup`, `/api/tax/lookup`, `/api/address/**`, `/api/upload/**` và đường dẫn ảnh đều tự động trỏ về `getApiBase()`.

---

## 3. Danh sách File tạo mới & chỉnh sửa

| Thao tác | Đường dẫn File | Mô tả thay đổi |
| :---: | :--- | :--- |
| `[MODIFY]` | `mobile/src/api/client.ts` | Thêm `DEFAULT_API_BASE`, `getApiBase`, `setApiBase`, `initApiBase`, `normalizeApiBase`, `validateApiBase`, `testApiConnection`; cập nhật `fetchJSON` dùng `getApiBase()`. |
| `[MODIFY]` | `mobile/src/api/agency.ts` | Đổi `API_BASE` sang `getApiBase()`. |
| `[MODIFY]` | `mobile/src/api/upload.ts` | Đổi `API_BASE` sang `getApiBase()`. |
| `[MODIFY]` | `mobile/src/api/auth.ts` | Bỏ import thừa `API_BASE`. |
| `[MODIFY]` | `mobile/src/utils.ts` | Đổi `API_BASE` sang `getApiBase()` trong `resolveImageUrl()`. |
| `[NEW]` | `mobile/src/context/ApiConfigContext.tsx` | Context quản lý `apiBase`, danh sách `presets`, `savedServers`, persistence `AsyncStorage`, và gate `isReady` trước khi render `AuthProvider`. |
| `[NEW]` | `mobile/src/components/ServerConfigModal.tsx` | Modal nhập/chọn/lưu/xóa/kiểm tra kết nối địa chỉ Backend API (dùng chung cho cả `LoginScreen` và `RegisterScreen`). |
| `[MODIFY]` | `mobile/App.tsx` | Bọc `<ApiConfigProvider>` quanh `<AuthProvider>`. |
| `[MODIFY]` | `mobile/src/screens/auth/LoginScreen.tsx` | Thêm thanh/nút chọn Backend API (góc trên hoặc dưới form) và gắn `<ServerConfigModal />`. |
| `[MODIFY]` | `mobile/src/screens/auth/RegisterScreen.tsx` | Thêm thanh/nút chọn Backend API ở đầu màn hình, gắn `<ServerConfigModal />`, và tự động reload `categories` + `provinces` khi `apiBase` thay đổi. |
