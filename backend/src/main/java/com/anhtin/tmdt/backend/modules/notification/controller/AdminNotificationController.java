package com.anhtin.tmdt.backend.modules.notification.controller;

import com.anhtin.tmdt.backend.modules.notification.dto.*;
import com.anhtin.tmdt.backend.modules.notification.service.NotificationCampaignService;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/notifications")
@PreAuthorize("hasAnyRole('ADMIN', 'COMPANY')")
public class AdminNotificationController {

    private final NotificationCampaignService campaignService;

    public AdminNotificationController(NotificationCampaignService campaignService) {
        this.campaignService = campaignService;
    }

    @GetMapping("/stats")
    public ResponseEntity<NotificationOverviewStatsDTO> getOverviewStats() {
        return ResponseEntity.ok(campaignService.getOverviewStats());
    }

    @GetMapping("/campaigns")
    public ResponseEntity<Page<NotificationCampaignDTO>> listCampaigns(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(campaignService.searchCampaigns(status, category, search, page, size));
    }

    @GetMapping("/campaigns/{id}")
    public ResponseEntity<NotificationCampaignDTO> getCampaign(@PathVariable Long id) {
        return ResponseEntity.ok(campaignService.getCampaignById(id));
    }

    @PostMapping("/campaigns")
    public ResponseEntity<NotificationCampaignDTO> createCampaign(
            @RequestBody NotificationCampaignRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "Admin";
        return ResponseEntity.ok(campaignService.createCampaign(req, username));
    }

    @PutMapping("/campaigns/{id}")
    public ResponseEntity<NotificationCampaignDTO> updateCampaign(
            @PathVariable Long id,
            @RequestBody NotificationCampaignRequest req
    ) {
        return ResponseEntity.ok(campaignService.updateCampaign(id, req));
    }

    @DeleteMapping("/campaigns/{id}")
    public ResponseEntity<Void> deleteCampaign(@PathVariable Long id) {
        campaignService.deleteCampaign(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/campaigns/{id}/send")
    public ResponseEntity<NotificationCampaignDTO> sendCampaignNow(@PathVariable Long id) {
        return ResponseEntity.ok(campaignService.sendCampaignNow(id));
    }

    @PostMapping("/campaigns/{id}/cancel")
    public ResponseEntity<NotificationCampaignDTO> cancelCampaign(@PathVariable Long id) {
        return ResponseEntity.ok(campaignService.cancelCampaign(id));
    }

    @PostMapping("/campaigns/{id}/duplicate")
    public ResponseEntity<NotificationCampaignDTO> duplicateCampaign(
            @PathVariable Long id,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "Admin";
        return ResponseEntity.ok(campaignService.duplicateCampaign(id, username));
    }

    @PostMapping("/campaigns/estimate-recipients")
    public ResponseEntity<Map<String, Long>> estimateRecipients(@RequestBody NotificationCampaignRequest req) {
        long count = campaignService.estimateTargetRecipients(
                req.getTargetType(),
                req.getTargetAgencyType(),
                req.getTargetAgencyIds()
        );
        return ResponseEntity.ok(Map.of("estimatedRecipients", count));
    }

    @GetMapping("/logs")
    public ResponseEntity<Page<AdminNotificationLogDTO>> getLogs(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String pushStatus,
            @RequestParam(required = false) Long campaignId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        return ResponseEntity.ok(campaignService.getAdminLogs(agencyId, category, pushStatus, campaignId, page, size));
    }
}
