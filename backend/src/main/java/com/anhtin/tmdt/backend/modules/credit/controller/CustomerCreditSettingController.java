package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.dto.CustomerCreditSettingDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.CustomerCreditSettingRequest;
import com.anhtin.tmdt.backend.modules.credit.service.CustomerCreditSettingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit/settings")
public class CustomerCreditSettingController {

    @Autowired
    private CustomerCreditSettingService settingService;

    @GetMapping
    public ResponseEntity<List<CustomerCreditSettingDTO>> getAllSettings(
            @RequestParam(required = false) Long agencyId
    ) {
        if (agencyId != null) {
            return ResponseEntity.ok(settingService.getSettingsByAgency(agencyId));
        }
        return ResponseEntity.ok(settingService.getAllSettings());
    }

    @PostMapping("/draft")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<CustomerCreditSettingDTO> createDraft(
            @RequestBody CustomerCreditSettingRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(settingService.createDraftSetting(req, username));
    }

    @PostMapping("/import")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<List<CustomerCreditSettingDTO>> importExcel(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime effectiveFrom,
            @RequestParam(required = false) String note,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(settingService.importSettingsFromExcel(file, effectiveFrom, note, username));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<CustomerCreditSettingDTO> updateDraft(
            @PathVariable Long id,
            @RequestBody CustomerCreditSettingRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(settingService.updateDraftSetting(id, req, username));
    }

    @PostMapping("/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<?> approveSettings(
            @RequestBody Map<String, List<Long>> body,
            Authentication auth
    ) {
        List<Long> ids = body.get("ids");
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Danh sách ID không được để trống"));
        }
        String username = auth != null ? auth.getName() : "ADMIN";
        settingService.approveSettings(ids, username);
        return ResponseEntity.ok(Map.of("message", "Duyệt thiết lập công nợ thành công", "count", ids.size()));
    }

    @PostMapping("/cancel")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<?> cancelSettings(@RequestBody Map<String, List<Long>> body) {
        List<Long> ids = body.get("ids");
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Danh sách ID không được để trống"));
        }
        settingService.cancelPendingSettings(ids);
        return ResponseEntity.ok(Map.of("message", "Hủy thiết lập chờ áp dụng thành công", "count", ids.size()));
    }

    @DeleteMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<?> deleteSettings(@RequestBody Map<String, List<Long>> body) {
        List<Long> ids = body.get("ids");
        if (ids == null || ids.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Danh sách ID không được để trống"));
        }
        settingService.deleteDraftSettings(ids);
        return ResponseEntity.ok(Map.of("message", "Xóa thiết lập nháp thành công", "count", ids.size()));
    }
}

