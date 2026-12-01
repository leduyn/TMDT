# Kế Hoạch Sửa Lỗi Chi Tiết Đơn Hàng, Bổ Sung Theo Dõi Đơn Hàng & Notification Badge (Mobile App & Backend)

> **Mã kế hoạch:** PLAN-ORDER-TRACKING-NOTIFICATION-V10  
> **Áp dụng cho:** Ứng dụng Mobile App (React Native / Expo) & Backend TMDT (Spring Boot)  
> **Căn cứ nghiệp vụ:** Đặc tả Luồng Đơn Hàng V10 & Hệ Thống Quản Lý Công Nợ Tân Thịnh V9  
> **Mục tiêu:** 
> 1. Sửa dứt điểm lỗi Alert *"Không thể tải thông tin đơn hàng"* khi truy cập chi tiết đơn hàng trên Mobile.
> 2. Bổ sung trọn vẹn màn hình và chức năng **Theo dõi đơn hàng (Order Tracking)** với tiến trình Stepper trực quan, phân loại tab trạng thái, đếm ngược 30 phút hủy/đặt lại, cảnh báo nợ quá hạn/vượt hạn mức 2 giờ, và thông tin giao nhận/chành xe.
> 3. Bổ sung **Notification Badge** số lượng cho **Giỏ hàng** (`totalItems`) và **Thông báo** (`unreadCount`) trên toàn bộ ứng dụng (Bottom Tab Bar, Top Header Bar trên Home & màn hình sản phẩm).

---

## 1. Phân Tích Hiện Trạng & Nguyên Nhân Gốc Rễ (Root Cause Analysis)

### 1.1. Nguyên nhân gây lỗi *"Không thể tải thông tin đơn hàng"* trên Mobile
Theo ảnh chụp màn hình thực tế từ thiết bị di động, khi vào xem chi tiết đơn hàng thì gặp màn hình xám và popup Alert: `Lỗi - Không thể tải thông tin đơn hàng`.

```mermaid
flowchart TD
    A["Thiết bị Mobile gọi GET /api/orders/{id}"] --> B{"Các điểm nghẽn kỹ thuật"}
    B -->|"1. Cơ chế nuốt lỗi"| C["OrderDetailScreen.tsx dùng .catch() chung chung, ẩn lỗi thật"]
    B -->|"2. Backend Hibernate"| D["OrderService.getOrderById thiếu @Transactional(readOnly=true) gây LazyInitializationException"]
    B -->|"3. Backend DTO Crash"| E["calculateHMKD() bị null hoặc throw RuntimeException khi agency chưa cấu hình hạn mức"]
    B -->|"4. Mismatched Enum & Types"| F["Mobile types thiếu trạng thái V10 (PENDING_CONFIRMATION, PACKING, DELIVERING...)"]
    B -->|"5. Mạng & Token"| G["IP API_BASE hoặc Token 401/403 không hiển thị rõ lý do cho người dùng"]
```

1. **Cơ chế bắt lỗi nuốt chi tiết (Error Masking) trên Mobile:**
   - Trong `mobile/src/screens/orders/OrderDetailScreen.tsx`:
     ```ts
     orderApi.getById(orderId)
       .then(order => { ... })
       .catch(() => Alert.alert('Lỗi', 'Không thể tải thông tin đơn hàng'))
     ```
   - Lỗi thực tế (401 hết phiên, 403 bị chặn quyền, 404 không tìm thấy ID, hoặc 500 lỗi logic Backend) bị bỏ qua hoàn toàn, khiến cả người dùng và lập trình viên không biết nguyên nhân thật sự.
2. **Nguy cơ lỗi Hibernate Lazy Loading tại Backend:**
   - `OrderService.getOrderById(Long id)` hiện tại chưa được gán `@Transactional(readOnly = true)`.
   - Khi `convertToDTO` truy cập vào tập hợp `order.getItems()` và `item.getProduct().getImageUrl()`, phiên Hibernate session có thể đã đóng, dẫn đến `org.hibernate.LazyInitializationException` khiến API trả về HTTP 500.
3. **Nguy cơ Exception khi tính toán hạn mức khả dụng (HMKD):**
   - Trong `OrderService.convertToDTO`:
     ```java
     if (order.getAgency() != null) {
         double hmkd = debtSettlementEngine.calculateHMKD(order.getAgency().getId());
         dto.setCurrentAvailableLimit(hmkd);
     }
     ```
   - Hàm `calculateHMKD` ném ra `RuntimeException("Không tìm thấy Khách hàng #" + agencyId)` nếu đại lý không tồn tại trong bảng hoặc gặp dữ liệu công nợ null mà không có `try-catch` bọc phòng vệ, làm crash toàn bộ API xem đơn.
4. **Lệch chuẩn Enum trạng thái giữa Mobile và Backend V10:**
   - File `mobile/src/types/index.ts` chỉ định nghĩa `OrderStatus` cũ: `'NEW' | 'PENDING' | 'PROCESSING' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED' | 'PENDING_PAYMENT' | 'RETURNED'`.
   - Backend V10 trả về các trạng thái mới: `DRAFT`, `PENDING_CONFIRMATION`, `CONFIRMED`, `PACKING`, `DELIVERING`, `DELIVERED`, `COMPLETED`, `CANCELLED`.
   - `STATUS_CONFIG` trong `OrderDetailScreen.tsx` không có key cho các trạng thái V10, dẫn đến thiếu icon/màu sắc hoặc crash UI.

---

### 1.2. Hiện trạng chức năng "Theo dõi đơn hàng" trên Mobile
1. **Chưa có màn hình Danh sách theo dõi đơn hàng riêng biệt:**
   - Mobile App hiện **không có màn hình xem danh sách đơn hàng** của tôi. Khách hàng/Đại lý sau khi đặt hàng chỉ có thể xem lại đơn nếu bấm từ màn hình Checkout hoặc từ màn hình Công nợ (`DebtScreen`).
   - Màn hình Trang chủ (`HomeScreen.tsx`) và Hồ sơ cá nhân (`ProfileScreen.tsx`) chưa có nút/shortcut vào "Đơn hàng của tôi / Theo dõi đơn hàng".
2. **Màn hình Chi tiết đơn hàng chưa đạt chuẩn quy trình V10:**
   - Thiếu **Stepper / Timeline** trực quan thể hiện 5 bước luồng đơn hàng: *Đặt đơn -> Chờ duyệt/Xác nhận -> Đang soạn hàng -> Đang giao hàng -> Đã giao hàng*.
   - Thiếu **Bộ đếm thời gian 30 phút (Countdown Timer 30m)**: Theo đặc tả V10, cho phép khách hàng hủy đơn hoặc đặt lại nhanh khi đơn chưa được kho chuyển sang trạng thái soạn hàng/giao hàng.
   - Thiếu **Hộp cảnh báo công nợ 2 giờ cho trạng thái `PENDING_CONFIRMATION`**: Khi đơn bị giữ do vướng nợ quá hạn (NQH) hoặc vượt hạn mức (HMKD), chưa hiển thị số tiền cần thanh toán và thời gian tự động hủy (2 tiếng).
   - Thiếu khối thông tin vận chuyển chi tiết: Chưa hiển thị đầy đủ thông tin Chành xe, Biển số xe, Tên và SĐT tài xế (có nút bấm gọi điện thoại nhanh).

---

### 1.3. Hiện trạng Notification Badge cho Giỏ hàng & Thông báo
1. **Giỏ hàng (Cart Badge):**
   - Trên **Bottom Tab Bar (`CustomTabBar2.tsx`)**: Tab "Cart" hiện không có Badge số lượng sản phẩm. Người dùng nhìn vào thanh điều hướng dưới cùng không biết trong giỏ có bao nhiêu món đồ.
   - Trên **Header Trang chủ (`HomeScreen.tsx`)**: Chỉ có nút Yêu thích (có badge) và nút Thông báo (chấm đỏ tĩnh), hoàn toàn thiếu nút Giỏ hàng.
   - Trên các màn hình danh mục/sản phẩm (`CategoryListScreen.tsx`, `CategoryProductsScreen.tsx`, `ProductListScreen.tsx`): Có nút Giỏ hàng nhưng không có badge số lượng.
2. **Thông báo (Notification Badge):**
   - Hiện tại nút Chuông trên `HomeScreen.tsx` chỉ hiển thị 1 dấu chấm đỏ cố định `width: 8, height: 8` (`<View style={styles.notiBadge} />`), không có số lượng thông báo chưa đọc và không biến mất khi đã đọc hết.
   - Chưa có `NotificationContext` quản lý toàn cục trạng thái số lượng thông báo chưa đọc (`unreadCount`), khiến số lượng không được đồng bộ tức thì khi đọc/nhận thông báo.

---

## 2. Kiến Trúc & Thiết Kế Giải Pháp Toàn Diện

### 2.1. Kiến trúc luồng trạng thái đơn hàng V10 trên Mobile

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Tạo đơn nháp
    DRAFT --> PENDING_CONFIRMATION: Đặt hàng (Vướng NQH / Vượt HMKD)
    DRAFT --> CONFIRMED: Đặt hàng (Đạt HMKD tự động duyệt)
    
    PENDING_CONFIRMATION --> CONFIRMED: NVKD duyệt ngoại lệ / KH thanh toán nợ
    PENDING_CONFIRMATION --> CANCELLED: Quá 2 giờ không thanh toán / Hủy trong 30p
    
    CONFIRMED --> PACKING: Kho xác nhận soạn hàng
    CONFIRMED --> CANCELLED: Hủy trong vòng 30 phút
    
    PACKING --> DELIVERING: Bàn giao Chành xe / Giao vận
    DELIVERING --> DELIVERED: Giao hàng thành công
    DELIVERED --> [*]
    CANCELLED --> [*]
```

### 2.2. Kiến trúc Notification Badge System (Giỏ hàng & Thông báo)

```mermaid
flowchart LR
    subgraph State["State Management"]
        CC["CartContext\n(totalItems: 3)"]
        NC["NotificationContext\n(unreadCount: 5)"]
    end

    subgraph UI["Giao diện hiển thị Badge"]
        TBC["Bottom Tab Bar\nCart Tab Badge (3)"]
        HC["Header HomeScreen\nCart (3) & Chuông (5)"]
        PC["Header Màn hình SP\nCart Header Badge (3)"]
        NS["NotificationsScreen\nĐọc tin -> Badge tự giảm"]
    end

    CC --> TBC
    CC --> HC
    CC --> PC
    NC --> HC
    NC --> NS
```

---

## 3. Kế Hoạch Triển Khai Chi Tiết (Phân Kỳ 5 Giai Đoạn)

### Phase 1: Sửa Dứt Điểm Lỗi Tải Đơn Hàng & Bảo Vệ Backend (Fix Core API & Types)
*Mục tiêu: Đảm bảo API xem chi tiết đơn hàng luôn hoạt động ổn định 100%, không bao giờ crash ngầm.*

1. **Khắc phục Backend `OrderService.java` & `OrderController.java`:**
   - Bổ sung `@Transactional(readOnly = true)` trên phương thức `getOrderById(Long id)` và `getMyOrders(...)`.
   - Bọc khối `try-catch` quanh `debtSettlementEngine.calculateHMKD(...)` trong `convertToDTO(...)` với giá trị fallback an toàn (0.0).
   - Thêm phương thức API `POST /api/orders/{id}/cancel` có kiểm tra điều kiện 30 phút và trạng thái đơn hàng theo đúng quy chuẩn V10.

2. **Cập nhật Types trên Mobile (`mobile/src/types/index.ts`):**
   - Cập nhật đầy đủ `OrderStatus` V10 (`DRAFT`, `PENDING_CONFIRMATION`, `CONFIRMED`, `PACKING`, `DELIVERING`, `DELIVERED`, `CANCELLED`).
   - Bổ sung các trường snapshot tài chính, phí ship, hoàn phí ship, người mua và countdown vào `OrderDTO`.

3. **Cải tiến Error Handling & Logging trên Mobile (`OrderDetailScreen.tsx`):**
   - Bắt lỗi chi tiết (Network, 401, 403, 404, 500) và hiển thị giao diện kèm nút **"Thử lại" (Retry)** thay vì màn hình xám.

---

### Phase 2: Triển Khai Notification Badge Cho Giỏ Hàng & Thông Báo (Cart & Notification Badges)
*Mục tiêu: Đảm bảo người dùng luôn thấy rõ số lượng sản phẩm trong giỏ và số thông báo chưa đọc ở mọi vị trí quan trọng.*

1. **Badge Giỏ hàng trên Bottom Tab Bar (`CustomTabBar2.tsx`):**
   - Tích hợp `useCart()` vào `CustomTabBar2.tsx`.
   - Bổ sung Badge số lượng màu đỏ tươi (`#EF4444`) với viền trắng nổi bật ở góc trên bên phải của Tab "Cart" (`totalItems > 0` hiển thị `totalItems > 99 ? '99+' : totalItems`).
   - Hiển thị mượt mà trên cả Tab thường và nút nổi (Floating action button) khi Tab Cart đang active.

2. **Badge Thông báo & Giỏ hàng trên Top Header Bar (`HomeScreen.tsx`):**
   - Bổ sung icon **Giỏ hàng (`cart-outline`)** trên Header `HomeScreen` bên cạnh icon Yêu thích và icon Thông báo.
   - Thêm Badge hiển thị `totalItems` cho nút Giỏ hàng trên Header.
   - Nâng cấp icon Chuông thông báo: Thay thế chấm đỏ tĩnh 8x8 bằng Badge hiển thị chính xác số thông báo chưa đọc (`unreadCount > 0` hiển thị `unreadCount > 99 ? '99+' : unreadCount`).

3. **Badge Giỏ hàng trên Header các màn hình danh mục & sản phẩm:**
   - `CategoryListScreen.tsx`: Thêm Badge vào `cartHeaderBtn`.
   - `CategoryProductsScreen.tsx`, `ProductListScreen.tsx`, `FavoriteProductsScreen.tsx`: Đảm bảo đồng bộ component nút Cart có Badge.

4. **Xây dựng `NotificationContext.tsx` (`mobile/src/context/NotificationContext.tsx`):**
   - Quản lý `notifications`, `unreadCount`, `refreshNotifications()`, `markAsRead(id)`, `markAllAsRead()`.
   - Đồng bộ tự động với `NotificationsScreen.tsx` và Header.
   - Wrap `<NotificationProvider>` vào `mobile/App.tsx`.

---

### Phase 3: Xây Dựng Màn Hình "Theo Dõi Đơn Hàng" (Order Tracking List Screen)
*Mục tiêu: Cung cấp màn hình danh sách đơn hàng chuyên nghiệp với các Tab lọc trạng thái theo đúng tiến trình V10.*

1. **Xây dựng màn hình `mobile/src/screens/orders/OrderTrackingScreen.tsx`:**
   - Thanh tìm kiếm theo mã đơn hàng (`orderCode`) hoặc tên người mua (`buyerName` / `customerName`).
   - 7 Tabs phân loại trạng thái:
     1. `Tất cả` (All)
     2. `Chờ xác nhận` (`PENDING_CONFIRMATION` / `PENDING_APPROVAL` / `PENDING_PAYMENT`)
     3. `Đã xác nhận` (`CONFIRMED`)
     4. `Đang soạn hàng` (`PACKING`)
     5. `Đang giao hàng` (`DELIVERING` / `SHIPPING`)
     6. `Đã giao` (`DELIVERED` / `COMPLETED`)
     7. `Đã hủy` (`CANCELLED`)
   - Order Card hiển thị: Mã đơn, Ngày đặt, Badge trạng thái có màu nhận diện, Tên người mua, Số lượng món, Tổng thanh toán, Phí ship, Cảnh báo hạn nợ, Kéo để làm mới (Pull-to-Refresh).

2. **Cập nhật `mobile/src/api/order.ts`:**
   - Bổ sung gọi API `getMyOrders()` và hàm `cancelOrder(id: number, reason: string)`.

---

### Phase 4: Nâng Cấp Toàn Diện Màn Hình Chi Tiết Đơn Hàng (`OrderDetailScreen.tsx`)
*Mục tiêu: Biến màn hình Chi tiết đơn hàng thành trung tâm theo dõi hành trình đơn hàng trực quan, đầy đủ thông tin.*

1. **Thành phần Stepper Tiến Trình Đơn Hàng (`OrderTrackingStepper.tsx`):**
   - Hiển thị 5 bước trực quan dạng timeline: Đặt đơn $\rightarrow$ Chờ duyệt/Xác nhận $\rightarrow$ Đang soạn hàng $\rightarrow$ Đang giao hàng $\rightarrow$ Đã giao hàng.
2. **Khối Đếm Ngược 30 Phút & Nút Hủy Đơn / Đặt Lại Nhanh:**
   - Hiển thị countdown `⏳ Còn 18:45 để Hủy hoặc Chỉnh sửa đơn hàng` và các nút thao tác.
3. **Khối Cảnh Báo Công Nợ Cho Đơn `PENDING_CONFIRMATION`:**
   - Hiển thị lý do bị chặn (`blockingReasons`), số tiền cần thanh toán giải tỏa, và thời gian tự động hủy (2 giờ).
4. **Khối Thông Tin Vận Chuyển & Chành Xe:**
   - Tên nhà xe / Chành xe, Biển số xe, Tên tài xế, SĐT tài xế kèm nút **"Gọi tài xế"** trực tiếp.
5. **Khối Chi Tiết Người Mua & Chi Phí V10:**
   - Mã NM, Tên NM, Địa chỉ, Bảng kê chi phí: Tiền hàng, Phí giao hàng, Hoàn phí vận chuyển, Tổng thanh toán.

---

### Phase 5: Tích Hợp Lối Tắt (Navigation & Shortcuts) & Kiểm Thử Toàn Diện
*Mục tiêu: Đưa tính năng Theo dõi đơn hàng vào các vị trí thuận tiện nhất trên ứng dụng di động và kiểm thử.*

1. **Cập nhật Navigation (`mobile/src/navigation/AppNavigator.tsx`):**
   - Đăng ký màn hình `OrderTrackingScreen` với tên route `OrderTracking`.
2. **Bổ sung lối tắt trên Trang Chủ (`mobile/src/screens/home/HomeScreen.tsx`):**
   - Thêm Bento Card / Shortcut "Theo dõi đơn hàng" ngay bên cạnh Khuyến mãi & Danh mục.
3. **Bổ sung mục Menu trên Hồ Sơ Cá Nhân (`mobile/src/screens/profile/ProfileScreen.tsx`):**
   - Thêm mục "Đơn hàng của tôi" nằm ngay dưới mục "Sản phẩm yêu thích".
4. **Kiểm thử & Rà soát (Verification):**
   - Chạy TypeScript check (`tsc --noEmit`) trên toàn bộ Mobile App.
   - Chạy Maven compile (`mvn test-compile`) trên Backend.

---

## 4. Kế Hoạch File Thay Đổi & Tạo Mới

| STT | File Path | Loại thao tác | Mục đích chính |
|:---:|:---|:---:|:---|
| 1 | `backend/.../modules/order/service/OrderService.java` | Chỉnh sửa | Bổ sung `@Transactional`, bọc try-catch `calculateHMKD`, thêm API cancel đơn trong 30p |
| 2 | `backend/.../modules/order/controller/OrderController.java` | Chỉnh sửa | Bổ sung endpoint cancel đơn hàng từ Mobile App |
| 3 | `mobile/src/types/index.ts` | Chỉnh sửa | Đồng bộ toàn bộ `OrderStatus` V10 và các trường snapshot V10 của `OrderDTO` |
| 4 | `mobile/src/api/client.ts` | Chỉnh sửa | Xử lý lỗi kết nối thân thiện, bắt rõ HTTP Status |
| 5 | `mobile/src/api/order.ts` | Chỉnh sửa | Bổ sung các phương thức lấy danh sách đơn và hủy đơn |
| 6 | `mobile/src/context/NotificationContext.tsx` | **Tạo mới** | Quản lý `unreadCount`, danh sách thông báo và đồng bộ toàn app |
| 7 | `mobile/App.tsx` | Chỉnh sửa | Bọc `<NotificationProvider>` vào cây ứng dụng |
| 8 | `mobile/src/components/CustomTabBar2.tsx` | Chỉnh sửa | Bổ sung Notification Badge số lượng cho Tab "Cart" (cả tab thường và floating button) |
| 9 | `mobile/src/screens/home/HomeScreen.tsx` | Chỉnh sửa | Thêm nút Giỏ hàng có Badge trên Header; thay chấm đỏ bằng Badge số lượng cho Chuông thông báo; thêm Bento Card theo dõi đơn |
| 10 | `mobile/src/screens/products/CategoryListScreen.tsx` | Chỉnh sửa | Thêm Badge giỏ hàng vào `cartHeaderBtn` |
| 11 | `mobile/src/components/orders/OrderTrackingStepper.tsx` | **Tạo mới** | Component Stepper 5 bước tiến trình trực quan |
| 12 | `mobile/src/screens/orders/OrderTrackingScreen.tsx` | **Tạo mới** | Màn hình danh sách theo dõi đơn hàng với 7 tabs trạng thái |
| 13 | `mobile/src/screens/orders/OrderDetailScreen.tsx` | Chỉnh sửa | Sửa lỗi crash, tích hợp Stepper, Countdown 30p, Cảnh báo nợ 2h, Thông tin chành xe & NM |
| 14 | `mobile/src/screens/profile/ProfileScreen.tsx` | Chỉnh sửa | Thêm Menu item "Đơn hàng của tôi" |
| 15 | `mobile/src/navigation/AppNavigator.tsx` | Chỉnh sửa | Đăng ký route `OrderTracking` |
