package com.anhtin.tmdt.backend.modules.visibility.controller;

import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilityProfileDTO;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilityProfileRequest;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilityScheduleDTO;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilityScheduleRequest;
import com.anhtin.tmdt.backend.modules.visibility.service.VisibilityProfileScheduleService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
public class VisibilityProfileScheduleController {

    @Autowired
    private VisibilityProfileScheduleService service;

    // ─── Profiles ──────────────────────────────────────────────────────────

    @GetMapping("/visibility-profiles")
    public ResponseEntity<List<VisibilityProfileDTO>> getAllProfiles() {
        return ResponseEntity.ok(service.getAllProfiles());
    }

    @GetMapping("/visibility-profiles/{id}")
    public ResponseEntity<VisibilityProfileDTO> getProfileById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getProfileById(id));
    }

    @PostMapping("/visibility-profiles")
    public ResponseEntity<VisibilityProfileDTO> createProfile(
            @Valid @RequestBody VisibilityProfileRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(service.createProfile(request, username));
    }

    @PutMapping("/visibility-profiles/{id}")
    public ResponseEntity<VisibilityProfileDTO> updateProfile(
            @PathVariable Long id,
            @Valid @RequestBody VisibilityProfileRequest request) {
        return ResponseEntity.ok(service.updateProfile(id, request));
    }

    @PatchMapping("/visibility-profiles/{id}/toggle")
    public ResponseEntity<VisibilityProfileDTO> toggleProfile(@PathVariable Long id) {
        return ResponseEntity.ok(service.toggleProfile(id));
    }

    @DeleteMapping("/visibility-profiles/{id}")
    public ResponseEntity<Void> deleteProfile(@PathVariable Long id) {
        service.deleteProfile(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/visibility-profiles/{profileId}/items/{itemId}")
    public ResponseEntity<Void> removeProfileItem(
            @PathVariable Long profileId,
            @PathVariable Long itemId) {
        service.removeProfileItem(profileId, itemId);
        return ResponseEntity.noContent().build();
    }

    // ─── Schedules ─────────────────────────────────────────────────────────

    @GetMapping("/visibility-schedules")
    public ResponseEntity<List<VisibilityScheduleDTO>> getAllSchedules() {
        return ResponseEntity.ok(service.getAllSchedules());
    }

    @PostMapping("/visibility-schedules")
    public ResponseEntity<VisibilityScheduleDTO> createSchedule(
            @Valid @RequestBody VisibilityScheduleRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(service.createSchedule(request, username));
    }

    @PutMapping("/visibility-schedules/{id}")
    public ResponseEntity<VisibilityScheduleDTO> updateSchedule(
            @PathVariable Long id,
            @Valid @RequestBody VisibilityScheduleRequest request) {
        return ResponseEntity.ok(service.updateSchedule(id, request));
    }

    @PostMapping("/visibility-schedules/{id}/execute-now")
    public ResponseEntity<VisibilityScheduleDTO> executeScheduleNow(@PathVariable Long id) {
        return ResponseEntity.ok(service.executeScheduleNow(id));
    }

    @PostMapping("/visibility-schedules/{id}/cancel")
    public ResponseEntity<VisibilityScheduleDTO> cancelSchedule(@PathVariable Long id) {
        return ResponseEntity.ok(service.cancelSchedule(id));
    }
}

