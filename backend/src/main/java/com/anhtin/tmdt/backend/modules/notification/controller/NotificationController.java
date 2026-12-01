package com.anhtin.tmdt.backend.modules.notification.controller;

import com.anhtin.tmdt.backend.modules.notification.dto.*;
import com.anhtin.tmdt.backend.modules.notification.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<NotificationPageResponse> getMyNotifications(
            @RequestParam(required = false, defaultValue = "ALL") String category,
            @RequestParam(required = false, defaultValue = "false") boolean unreadOnly,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "30") int size,
            Authentication auth
    ) {
        return ResponseEntity.ok(notificationService.getMyNotifications(auth, category, unreadOnly, page, size));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(Authentication auth) {
        return ResponseEntity.ok(Map.of("unreadCount", notificationService.getUnreadCount(auth)));
    }

    @GetMapping("/{id}/detail")
    public ResponseEntity<NotificationDetailDTO> getDetail(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(notificationService.getNotificationDetail(id, auth));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationDTO> markRead(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(notificationService.markAsRead(id, auth));
    }

    @PutMapping("/read-all")
    public ResponseEntity<Map<String, Integer>> markAllRead(
            @RequestParam(required = false) String category,
            Authentication auth
    ) {
        int updated = notificationService.markAllAsRead(category, auth);
        return ResponseEntity.ok(Map.of("updatedCount", updated));
    }

    @PostMapping("/device-tokens")
    public ResponseEntity<Map<String, String>> registerDeviceToken(
            @RequestBody RegisterDeviceTokenRequest request,
            Authentication auth
    ) {
        notificationService.registerDeviceToken(request, auth);
        return ResponseEntity.ok(Map.of("status", "REGISTERED"));
    }

    @DeleteMapping("/device-tokens")
    public ResponseEntity<Map<String, String>> unregisterDeviceToken(
            @RequestBody(required = false) Map<String, String> body,
            @RequestParam(required = false) String token,
            Authentication auth
    ) {
        String pushToken = (body != null && body.get("expoPushToken") != null)
                ? body.get("expoPushToken")
                : token;
        notificationService.unregisterDeviceToken(pushToken, auth);
        return ResponseEntity.ok(Map.of("status", "UNREGISTERED"));
    }
}
