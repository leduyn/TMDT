package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.dto.*;
import com.anhtin.tmdt.backend.modules.region.entity.SyncHistory;
import com.anhtin.tmdt.backend.modules.region.repository.SyncHistoryRepository;
import com.anhtin.tmdt.backend.modules.region.service.AddressMappingService;
import com.anhtin.tmdt.backend.modules.region.service.ProvinceMappingService;
import com.anhtin.tmdt.backend.modules.region.service.RegionSyncService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/address")
@CrossOrigin(origins = "*")
public class SyncController {

    @Autowired
    private RegionSyncService syncService;

    @Autowired
    private SyncHistoryRepository syncHistoryRepository;

    @Autowired
    private AddressMappingService mappingService;

    @Autowired
    private ProvinceMappingService provinceMappingService;

    /**
     * Trigger đồng bộ dữ liệu địa chính từ API ngoài.
     * Chạy bất đồng bộ (async) dưới nền.
     */
    @PostMapping("/sync")
    public Map<String, String> triggerSync() {
        if (syncService.isSyncing()) {
            return Map.of(
                "status", "ALREADY_RUNNING",
                "message", "Quá trình đồng bộ đang chạy. Vui lòng đợi hoàn tất."
            );
        }

        syncService.triggerSync("ADMIN");
        return Map.of(
            "status", "STARTED",
            "message", "Đã bắt đầu đồng bộ dữ liệu địa chính. Theo dõi tiến trình qua GET /api/admin/address/sync/status"
        );
    }

    /**
     * Xem trạng thái đồng bộ hiện tại.
     */
    @GetMapping("/sync/status")
    public SyncStatusDTO getSyncStatus() {
        SyncStatusDTO dto = new SyncStatusDTO();
        dto.setRunning(syncService.isSyncing());
        dto.setStatus(syncService.getCurrentStatusMsg());
        dto.setTotalRecords(syncService.getTotalCount());
        return dto;
    }

    /**
     * Xem lịch sử đồng bộ.
     */
    @GetMapping("/sync/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY')")
    public List<SyncHistoryDTO> getSyncHistory() {
        return syncHistoryRepository.findByOrderByStartedAtDesc().stream()
            .map(this::toDTO)
            .collect(Collectors.toList());
    }

    private SyncHistoryDTO toDTO(SyncHistory entity) {
        SyncHistoryDTO dto = new SyncHistoryDTO();
        dto.setId(entity.getId());
        dto.setSyncType(entity.getSyncType());
        dto.setStatus(entity.getStatus());
        dto.setStartedAt(entity.getStartedAt());
        dto.setCompletedAt(entity.getCompletedAt());
        dto.setTotalRecords(entity.getTotalRecords());
        dto.setErrorMessage(entity.getErrorMessage());
        dto.setTriggeredBy(entity.getTriggeredBy());
        return dto;
    }

    /**
     * Lấy danh sách phường cũ chưa có mapping với phường mới.
     * Có thể lọc theo tỉnh (provinceCode).
     */
    @GetMapping("/unmapped-legacy-wards")
    @PreAuthorize("hasRole('ADMIN')")
    public List<UnmappedLegacyWardDTO> getUnmappedLegacyWards(
            @RequestParam(required = false) Long provinceCode) {
        return mappingService.getUnmappedLegacyWards(provinceCode);
    }

    /**
     * Gợi ý phường mới (current) cho 1 phường cũ dựa trên fuzzy match name.
     */
    @GetMapping("/suggest-current-wards")
    @PreAuthorize("hasRole('ADMIN')")
    public List<CurrentRegionDTO> suggestCurrentWards(
            @RequestParam Long legacyWardCode,
            @RequestParam(required = false) Long provinceCode) {
        return mappingService.suggestCurrentWards(legacyWardCode, provinceCode);
    }

    /**
     * Tạo mapping thủ công giữa 1 phường cũ và 1 phường mới.
     */
    @PostMapping("/map-ward")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, String> createMapping(@RequestBody MapWardRequest request) {
        mappingService.createMapping(request);
        return Map.of("status", "OK", "message", "Mapping đã được tạo.");
    }

    // --- Province Mapping CRUD ---

    @GetMapping("/province-mappings")
    public List<ProvinceMappingDTO> listProvinceMappings() {
        return provinceMappingService.getAll();
    }

    @PostMapping("/province-mappings")
    public Map<String, Object> createProvinceMapping(@RequestBody @Valid CreateProvinceMappingRequest request) {
        ProvinceMappingDTO dto = provinceMappingService.create(request);
        return Map.of("status", "OK", "message", "Mapping tỉnh đã được tạo.", "data", dto);
    }

    @DeleteMapping("/province-mappings/{id}")
    public Map<String, String> deleteProvinceMapping(@PathVariable Long id) {
        provinceMappingService.delete(id);
        return Map.of("status", "OK", "message", "Mapping tỉnh đã được xóa.");
    }

    // --- Ward Mapping CRUD ---

    @GetMapping("/ward-mappings")
    public List<WardMappingDTO> listWardMappings() {
        return mappingService.getAllWardMappings();
    }

    @DeleteMapping("/ward-mappings/{id}")
    public Map<String, String> deleteWardMapping(@PathVariable Long id) {
        mappingService.deleteWardMapping(id);
        return Map.of("status", "OK", "message", "Mapping phường đã được xóa.");
    }
}
