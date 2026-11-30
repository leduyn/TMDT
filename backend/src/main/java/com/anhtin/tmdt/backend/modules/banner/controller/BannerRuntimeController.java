package com.anhtin.tmdt.backend.modules.banner.controller;

import com.anhtin.tmdt.backend.modules.banner.dto.BannerRuntimeDTO;
import com.anhtin.tmdt.backend.modules.banner.dto.BannerTrackRequest;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerPlacementType;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerPlatform;
import com.anhtin.tmdt.backend.modules.banner.service.BannerService;
import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/public/banners")
public class BannerRuntimeController {

    @Autowired
    private BannerService bannerService;

    @GetMapping("/runtime")
    public List<BannerRuntimeDTO> getRuntimeBanners(
            @RequestParam BannerPlacementType placement,
            @RequestParam(required = false) String pageKey,
            @RequestParam(required = false) String targetId,
            @RequestParam(required = false, defaultValue = "MOBILE") BannerPlatform platform,
            @RequestParam(required = false) String deviceId,
            @RequestParam(required = false) String sessionId,
            Authentication authentication
    ) {
        return bannerService.getRuntimeBanners(
                placement, pageKey, targetId, platform, deviceId, sessionId, authentication);
    }

    @PostMapping("/{id}/track")
    public ResponseEntity<?> trackEvent(
            @PathVariable Long id,
            @Valid @RequestBody BannerTrackRequest request,
            Authentication authentication
    ) {
        bannerService.trackEvent(id, request, authentication);
        return ResponseEntity.ok(new MessageResponse("Tracked"));
    }
}

