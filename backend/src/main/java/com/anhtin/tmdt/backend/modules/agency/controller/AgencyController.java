package com.anhtin.tmdt.backend.modules.agency.controller;

import com.anhtin.tmdt.backend.modules.agency.dto.*;
import com.anhtin.tmdt.backend.modules.agency.service.AgencyService;
import com.anhtin.tmdt.backend.modules.common.dto.CategoryDTO;
import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.price.service.PriceListService;
import com.anhtin.tmdt.backend.security.services.AgencyAccessUtils;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/agencies")
@CrossOrigin(origins = "*")
@SuppressWarnings("null")
public class AgencyController {

    @Autowired
    private AgencyService agencyService;

    @Autowired
    private PriceListService priceListService;

    @GetMapping
    @PreAuthorize("hasRole('COMPANY')")
    public List<AgencyDTO> getAllAgencies() {
        return agencyService.getAllAgencies();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'AGENCY')")
    public AgencyDTO getAgencyById(@PathVariable Long id) {
        return agencyService.getAgencyById(id);
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody AgencyRegisterRequest request) {
        try {
            AgencyDTO agency = agencyService.register(request);
            return ResponseEntity.ok(agency);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('COMPANY')")
    public AgencyDTO createAgency(@RequestBody AgencyRequest request) {
        return agencyService.createAgency(request);
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('COMPANY')")
    public AgencyDTO approveAgency(@PathVariable Long id, @RequestBody AgencyApproveRequest request) {
        return agencyService.approveAgency(id, request);
    }

    @GetMapping("/{id}/prices")
    @PreAuthorize("hasRole('COMPANY')")
    public ResponseEntity<?> getAgencyPrices(@PathVariable Long id) {
        try {
            com.anhtin.tmdt.backend.modules.price.entity.PriceList priceList = priceListService.resolveForAgency(id);
            java.util.Map<String, Object> result = new java.util.HashMap<>();
            result.put("id", priceList.getId());
            result.put("name", priceList.getName());
            result.put("agencyId", id);
            return ResponseEntity.ok(result);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public AgencyDTO updateAgency(@PathVariable Long id, @RequestBody AgencyRequest request) {
        return agencyService.updateAgency(id, request);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('AGENCY')")
    public AgencyDTO getMyAgency() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
        return agencyService.getAgencyById(agencyId);
    }

    @GetMapping("/{id}/customers")
    @PreAuthorize("hasAnyRole('COMPANY', 'AGENCY')")
    public List<AgencyCustomerDTO> getAgencyCustomers(@PathVariable Long id) {
        return agencyService.getAgencyCustomers(id);
    }

    @GetMapping("/{id}/categories")
    @PreAuthorize("hasAnyRole('COMPANY', 'AGENCY')")
    public List<CategoryDTO> getAgencyCategories(@PathVariable Long id) {
        return agencyService.getAgencyCategories(id);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('COMPANY')")
    public AgencyDTO updateAgencyStatus(@PathVariable Long id, @RequestParam String action) {
        return agencyService.updateStatus(id, action);
    }

    @GetMapping("/categories/stats")
    @PreAuthorize("hasRole('COMPANY')")
    public List<Map<String, Object>> getCategoryStats() {
        return agencyService.getCategoryStats();
    }

    @GetMapping("/by-category/{categoryId}")
    @PreAuthorize("hasRole('COMPANY')")
    public List<Map<String, Object>> getAgenciesByCategory(@PathVariable Long categoryId) {
        return agencyService.getAgenciesByCategory(categoryId);
    }

    @GetMapping("/{id}/opened-categories")
    @PreAuthorize("hasRole('AGENCY')")
    public List<Long> getOpenedCategories(@PathVariable Long id) {
        return agencyService.getOpenedCategoryIds(id);
    }

    @PutMapping("/{id}/categories")
    @Transactional
    public ResponseEntity<?> saveAgencyCategories(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        String source = (String) body.getOrDefault("source", "MANUAL");
        @SuppressWarnings("unchecked")
        List<Integer> categoryIds = (List<Integer>) body.get("categoryIds");
        List<Long> longIds = categoryIds.stream().map(Integer::longValue).collect(Collectors.toList());
        String note = (String) body.get("note");

        String performedBy = "AGENCY";
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        if (auth != null && auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_COMPANY"))) {
            performedBy = "USER";
        }

        agencyService.saveCategoriesWithHistory(id, source, longIds, performedBy, note);
        return ResponseEntity.ok(new MessageResponse("Đã lưu danh mục"));
    }

    @PostMapping("/me/request-upgrade")
    @PreAuthorize("hasRole('AGENCY')")
    public ResponseEntity<?> requestUpgrade(@RequestBody(required = false) UpgradeRequest request) {
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                    .getContext().getAuthentication();
            if (AgencyAccessUtils.isStaff(auth)) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Chỉ chủ tài khoản đại lý mới có quyền gửi yêu cầu chuyển đổi loại tài khoản"));
            }
            Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
            UpgradeRequest effectiveReq = request != null ? request : new UpgradeRequest();
            if (effectiveReq.getTargetType() == null || effectiveReq.getTargetType().isBlank()) {
                effectiveReq.setTargetType("WHOLESALE");
            }
            if (request == null) {
                effectiveReq.setAgreedToTerms(true);
            }
            String requesterName = auth != null ? auth.getName() : null;
            AgencyTypeChangeHistoryDTO dto = agencyService.requestTypeChange(agencyId, requesterName, effectiveReq);
            return ResponseEntity.ok(Map.of("message", "Yêu cầu nâng cấp đã được gửi", "request", dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/me/type-change-request")
    @PreAuthorize("hasRole('AGENCY')")
    public ResponseEntity<?> requestTypeChange(@RequestBody UpgradeRequest request) {
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                    .getContext().getAuthentication();
            if (AgencyAccessUtils.isStaff(auth)) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Chỉ chủ tài khoản đại lý mới có quyền gửi yêu cầu chuyển đổi loại tài khoản"));
            }
            Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
            String requesterName = auth != null ? auth.getName() : null;
            AgencyTypeChangeHistoryDTO dto = agencyService.requestTypeChange(agencyId, requesterName, request);
            String msg = "RETAIL".equalsIgnoreCase(dto.getNewType())
                    ? "Yêu cầu chuyển về Khách lẻ đã được gửi. Vui lòng chờ Công ty xét duyệt."
                    : "Yêu cầu nâng cấp lên Khách sỉ đã được gửi. Vui lòng chờ Công ty xét duyệt.";
            return ResponseEntity.ok(Map.of("message", msg, "request", dto));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @DeleteMapping("/me/type-change-request/{historyId}")
    @PreAuthorize("hasRole('AGENCY')")
    public ResponseEntity<?> cancelTypeChangeRequest(@PathVariable Long historyId) {
        try {
            org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                    .getContext().getAuthentication();
            if (AgencyAccessUtils.isStaff(auth)) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN)
                        .body(Map.of("message", "Chỉ chủ tài khoản đại lý mới có quyền hủy yêu cầu chuyển đổi"));
            }
            Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
            agencyService.cancelTypeChangeRequest(agencyId, historyId);
            return ResponseEntity.ok(Map.of("message", "Đã hủy yêu cầu chuyển đổi loại tài khoản"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @GetMapping("/me/upgrade-status")
    @PreAuthorize("hasRole('AGENCY')")
    public ResponseEntity<?> getUpgradeStatus() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
        return ResponseEntity.ok(agencyService.getTypeSwitchStatus(agencyId));
    }

    @GetMapping("/me/type-history")
    @PreAuthorize("hasRole('AGENCY')")
    public List<AgencyTypeChangeHistoryDTO> getMyTypeHistory() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder
                .getContext().getAuthentication();
        Long agencyId = AgencyAccessUtils.resolveAgencyId(auth);
        return agencyService.getTypeHistory(agencyId);
    }
}
