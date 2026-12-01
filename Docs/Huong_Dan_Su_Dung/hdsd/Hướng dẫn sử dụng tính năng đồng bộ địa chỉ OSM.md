# Hướng dẫn sử dụng tính năng đồng bộ địa chỉ OSM

---

## 1. Giao diện Web (OsmSyncTool)

Vào menu quản lý địa chỉ → tab **Đồng bộ OSM**.

### Chọn tỉnh/quận để đồng bộ

- **Cây tỉnh — quận**: Bấm ▶ để mở rộng từng tỉnh, xem danh sách các quận/huyện trực thuộc
- **Checkbox 3 trạng thái**:
  - ☑ **Tích xanh đậm** = chọn toàn bộ tỉnh (đồng bộ tất cả quận trong tỉnh)
  - ▣ **Hình vuông** = chọn một số quận trong tỉnh (chưa chọn hết)
  - ☐ **Ô trống** = không chọn gì
- **Chọn hỗn hợp**: Vừa chọn nguyên tỉnh, vừa chọn lẻ từng quận ở tỉnh khác

### Thực hiện đồng bộ

- Bấm **"Đồng bộ (N tỉnh · M quận)"** để bắt đầu
- Hệ thống tự động chạy lần lượt từng task:
  1. **Fetch**: Gọi Overpass API lấy dữ liệu OSM cho quận đó
  2. **Import**: Đọc file JSON vừa fetch, enrich với ranh giới từ GeoJSON, ghi vào DB
- **Progress panel** hiển thị: thanh tiến trình, số task đã chạy/tổng số, tên task đang chạy, tổng số bản ghi đã đồng bộ

### Theo dõi trạng thái

- **Bảng trạng thái** liệt kê từng tỉnh với trạng thái (CHƯA ĐỒNG BỘ / ĐANG CHẠY / HOÀN TẤT / LỖI)
- Bấm vào thẻ tỉnh để mở rộng xem trạng thái từng quận
- Progress tự động poll mỗi 3 giây khi có task đang chạy

### Tìm kiếm địa chỉ OSM

Sau khi đồng bộ, dùng **AddressSearchInput** (có prop `osmSearch=true`) để tìm kiếm địa chỉ OSM đã import.

---

## 2. CLI (Python scripts)

### Fetch dữ liệu OSM

```bash
# Fetch toàn bộ tỉnh (tất cả quận)
python fetch_osm_addresses.py --province 79

# Fetch một quận cụ thể
python fetch_osm_addresses.py --province 79 --district 760

# Fetch nhiều tỉnh
python fetch_osm_addresses.py --province 79,48,1
```

Output: `data/{provCode}_{districtCode}_{slug}.json`

### Import vào database

```bash
python import_osm_addresses.py --file data/79_760_quan1.json --boundary vietnam_boundaries.geojson
```

---

## 3. API Backend

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| `POST` | `/api/region/osm-sync/sync` | Bắt đầu đồng bộ |
| `GET` | `/api/region/osm-sync/status` | Trạng thái tất cả tỉnh (kèm danh sách quận) |
| `GET` | `/api/region/osm-sync/progress` | Tiến trình tổng thể (số task, trạng thái) |
| `GET` | `/api/region/osm-sync/districts?provinceCode=X` | Danh sách quận theo tỉnh |

### Body mẫu cho mix mode (chọn hỗn hợp)

```json
{
  "provinceCodes": [79],
  "districts": [
    { "provinceCode": 48, "districtCode": 490 }
  ]
}
```

→ Chọn nguyên tỉnh 79 (tự động tách thành N task quận) + thêm quận 490 của tỉnh 48.
