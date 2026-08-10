# Kế hoạch xử lý địa chỉ - OSM Sync cải tiến

## Mục tiêu
1. Sync theo quận/huyện thay vì toàn tỉnh
2. Gộp fetch + import (boundary enrichment) vào một quy trình
3. Hiển thị real-time progress trên frontend

## Kiến trúc tổng thể

### Flow sync mới
```
User chọn tỉnh hoặc district
  → Backend tạo N task (1 task/district)
  → Mỗi task chạy tuần tự:
    1. fetch_osm_addresses.py --province X --district Y
       → JSON file: {provCode}_{districtCode}_{slug}.json
    2. import_osm_addresses.py --file {json} --boundary vietnam_boundaries.geojson
       → Import vào osm_address table (với boundary enrichment)
  → Cập nhật syncedCount real-time
  → Frontend poll /progress mỗi 3s
```

### A. Python — fetch_osm_addresses.py
- Thêm flag `--district <code>`
- Khi có `--district`: query Overpass cho 1 district duy nhất (level=8/9)
- Output file: `{provCode}_{districtCode}_{slug}.json`
- Kế thừa addr:place support đã có

### B. Backend — Entity & Migration
**OsmSyncTask.java** — thêm:
- `districtCode` (Long, nullable)
- `districtName` (String, nullable)
- `syncedCount` (Integer)
- `taskOrder` (Integer)

### C. Backend — DTOs mới
- `OsmDistrictStatusDTO` — trạng thái từng district
- `OsmSyncProgressDTO` — progress tổng thể real-time
- `OsmSyncRequest` — thêm `districts` field (mix mode)
- `OsmProvinceStatusDTO` — thêm `syncedCount` + `districts`

### D. Backend — Service (OsmSyncService)
- `startSync()`: nhận provinceCodes → lookup districts → tạo N tasks; nhận districts lẻ → tạo task riêng
- `runSingleTask()`: gọi fetch → đếm elements → gọi import → cập nhật kết quả
- `getProgress()`: tổng hợp task RUNNING/COMPLETED → progress DTO

### E. Backend — Controller
- `POST /sync` — nhận provinceCodes + districts
- `GET /status` — trả về kèm districts lồng
- `GET /progress` — real-time progress
- `GET /districts?provinceCode=X` — danh sách district + status

### F. Frontend — addressApi.ts
- Types: `OsmDistrictStatusDTO`, `OsmSyncProgressDTO`
- Update `OsmProvinceStatusDTO` thêm syncedCount, districts
- API: `startOsmSync` (body mới), `getOsmSyncProgress`, `getOsmDistricts`

### G. Frontend — OsmSyncTool.tsx (viết lại)
- Tree view: tỉnh expand → districts
- Checkbox 3 trạng thái (all/intermediate/none)
- Progress panel: progress bar + task list + synced count
- Poll 3s khi RUNNING

## Files thay đổi

| File | Hành động |
|---|---|
| `fetch_osm_addresses.py` | Sửa — thêm `--district` |
| Backend: `OsmSyncTask.java` | Sửa — thêm 4 field |
| Backend: `OsmSyncRequest.java` | Sửa — thêm DistrictRequest |
| Backend: `OsmProvinceStatusDTO.java` | Sửa — thêm syncedCount + districts |
| Backend: `OsmDistrictStatusDTO.java` | Mới |
| Backend: `OsmSyncProgressDTO.java` | Mới |
| Backend: `OsmSyncTaskRepository.java` | Sửa — thêm queries |
| Backend: `OsmSyncService.java` | Sửa lớn |
| Backend: `OsmSyncController.java` | Sửa — thêm endpoints |
| Backend: `V20260731__alter_osm_sync_tasks.sql` | Mới |
| Frontend: `addressApi.ts` | Sửa — thêm types + APIs |
| Frontend: `OsmSyncTool.tsx` | Viết lại |
