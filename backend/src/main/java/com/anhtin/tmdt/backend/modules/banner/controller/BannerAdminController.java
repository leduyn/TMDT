package com.anhtin.tmdt.backend.modules.banner.controller;

import com.anhtin.tmdt.backend.modules.banner.dto.*;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerPlacementType;
import com.anhtin.tmdt.backend.modules.banner.service.AudienceEvaluatorService;
import com.anhtin.tmdt.backend.modules.banner.service.BannerService;
import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/admin/banners")
@PreAuthorize("hasRole('COMPANY')")
public class BannerAdminController {

    @Autowired
    private BannerService bannerService;

    @Autowired
    private AudienceEvaluatorService audienceEvaluatorService;

    @GetMapping
    public List<BannerDTO> getAll(
            @RequestParam(required = false) BannerPlacementType placementType,
            @RequestParam(required = false) Boolean active
    ) {
        return bannerService.getAllBanners(placementType, active);
    }

    @GetMapping("/filter-options")
    public BannerFilterOptionsDTO getFilterOptions() {
        return bannerService.getFilterOptions();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(bannerService.getBannerById(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody BannerRequest request) {
        try {
            return ResponseEntity.ok(bannerService.createBanner(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody BannerRequest request) {
        try {
            return ResponseEntity.ok(bannerService.updateBanner(id, request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<?> toggleActive(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(bannerService.toggleActive(id));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            bannerService.deleteBanner(id);
            return ResponseEntity.ok(new MessageResponse("Đã xóa banner thành công"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PostMapping("/preview-audience")
    public AudiencePreviewResponse previewAudience(@RequestBody AudiencePreviewRequest request) {
        return audienceEvaluatorService.previewAudience(request);
    }
}

