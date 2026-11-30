package com.anhtin.tmdt.backend.modules.order.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.order.entity.*;
import com.anhtin.tmdt.backend.modules.order.repository.*;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api")
public class ShippingPolicyController {

    @Autowired
    private ShippingFeeSettingRepository shippingFeeSettingRepository;

    @Autowired
    private ShippingRefundPolicyRepository shippingRefundPolicyRepository;

    @Autowired
    private ShippingRefundPolicyHistoryRepository shippingRefundPolicyHistoryRepository;

    private String resolveUsername(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof UserDetailsImpl) {
            return ((UserDetailsImpl) authentication.getPrincipal()).getUsername();
        }
        return "SYSTEM";
    }

    // --- 1. Phí giao hàng toàn hệ thống ---

    @GetMapping("/shipping-fees")
    public ResponseEntity<?> getCurrentShippingFee() {
        ShippingFeeSetting setting = shippingFeeSettingRepository.findCurrentSetting()
                .orElseGet(() -> new ShippingFeeSetting(0.0, "SYSTEM"));
        return ResponseEntity.ok(setting);
    }

    @GetMapping("/shipping-fees/history")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<List<ShippingFeeSetting>> getShippingFeeHistory() {
        return ResponseEntity.ok(shippingFeeSettingRepository.findAll());
    }

    @PostMapping("/shipping-fees")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> updateShippingFee(@RequestBody ShippingFeeSetting req, Authentication authentication) {
        if (req.getFeeAmount() == null || req.getFeeAmount() < 0) {
            return ResponseEntity.badRequest().body(new MessageResponse("Giá trị phí giao hàng không hợp lệ"));
        }
        String username = resolveUsername(authentication);
        ShippingFeeSetting newSetting = new ShippingFeeSetting(req.getFeeAmount(), username);
        shippingFeeSettingRepository.save(newSetting);
        return ResponseEntity.ok(newSetting);
    }

    // --- 2. Chính sách hoàn phí theo cấp bậc ---

    @GetMapping("/shipping-refund-policies")
    public ResponseEntity<List<ShippingRefundPolicy>> getAllPolicies() {
        return ResponseEntity.ok(shippingRefundPolicyRepository.findAll());
    }

    @GetMapping("/shipping-refund-policies/{id}")
    public ResponseEntity<?> getPolicyById(@PathVariable Long id) {
        return shippingRefundPolicyRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/shipping-refund-policies")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> createPolicy(@RequestBody ShippingRefundPolicy policy, Authentication authentication) {
        String username = resolveUsername(authentication);
        policy.setCreatedBy(username);
        policy.setUpdatedBy(username);
        policy.setStatus(ShippingRefundPolicyStatus.DRAFT);
        ShippingRefundPolicy saved = shippingRefundPolicyRepository.save(policy);

        shippingRefundPolicyHistoryRepository.save(new ShippingRefundPolicyHistory(
                saved.getId(), "CREATE", saved.getEffectiveFrom(), saved.getEffectiveTo(),
                username, "Tạo mới thiết lập hoàn phí", saved.getStatus().name()
        ));

        return ResponseEntity.ok(saved);
    }

    @PutMapping("/shipping-refund-policies/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> updatePolicy(
            @PathVariable Long id,
            @RequestBody ShippingRefundPolicy req,
            @RequestParam(required = false) String note,
            Authentication authentication
    ) {
        ShippingRefundPolicy policy = shippingRefundPolicyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chính sách hoàn phí #" + id));

        String username = resolveUsername(authentication);
        policy.setName(req.getName());
        policy.setEffectiveFrom(req.getEffectiveFrom());
        policy.setEffectiveTo(req.getEffectiveTo());
        policy.setTargetRank(req.getTargetRank() != null ? req.getTargetRank() : "ALL");
        policy.setAppEnabled(req.getAppEnabled());
        policy.setMinOrderValueApp(req.getMinOrderValueApp());
        policy.setRefundNoteApp(req.getRefundNoteApp());
        policy.setCmsEnabled(req.getCmsEnabled());
        policy.setMinOrderValueCms(req.getMinOrderValueCms());
        policy.setRefundNoteCms(req.getRefundNoteCms());
        policy.setUpdatedBy(username);

        ShippingRefundPolicy saved = shippingRefundPolicyRepository.save(policy);

        shippingRefundPolicyHistoryRepository.save(new ShippingRefundPolicyHistory(
                saved.getId(), "UPDATE", saved.getEffectiveFrom(), saved.getEffectiveTo(),
                username, note != null ? note : "Điều chỉnh thiết lập hoàn phí", saved.getStatus().name()
        ));

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/shipping-refund-policies/{id}/approve")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> approvePolicy(@PathVariable Long id, Authentication authentication) {
        ShippingRefundPolicy policy = shippingRefundPolicyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chính sách hoàn phí #" + id));

        String username = resolveUsername(authentication);
        LocalDateTime now = LocalDateTime.now();

        if (policy.getEffectiveFrom().isAfter(now)) {
            policy.setStatus(ShippingRefundPolicyStatus.PENDING);
        } else {
            policy.setStatus(ShippingRefundPolicyStatus.ACTIVE);
            policy.setEffectiveFrom(now);
        }
        policy.setUpdatedBy(username);
        ShippingRefundPolicy saved = shippingRefundPolicyRepository.save(policy);

        shippingRefundPolicyHistoryRepository.save(new ShippingRefundPolicyHistory(
                saved.getId(), "APPROVE", saved.getEffectiveFrom(), saved.getEffectiveTo(),
                username, "Duyệt áp dụng chính sách", saved.getStatus().name()
        ));

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/shipping-refund-policies/{id}/stop")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> stopPolicy(@PathVariable Long id, Authentication authentication) {
        ShippingRefundPolicy policy = shippingRefundPolicyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chính sách hoàn phí #" + id));

        String username = resolveUsername(authentication);
        policy.setStatus(ShippingRefundPolicyStatus.INACTIVE);
        policy.setUpdatedBy(username);
        ShippingRefundPolicy saved = shippingRefundPolicyRepository.save(policy);

        shippingRefundPolicyHistoryRepository.save(new ShippingRefundPolicyHistory(
                saved.getId(), "STOP", saved.getEffectiveFrom(), saved.getEffectiveTo(),
                username, "Dừng áp dụng chính sách", saved.getStatus().name()
        ));

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/shipping-refund-policies/{id}/cancel")
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<?> cancelPolicy(@PathVariable Long id, Authentication authentication) {
        ShippingRefundPolicy policy = shippingRefundPolicyRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chính sách hoàn phí #" + id));

        String username = resolveUsername(authentication);
        policy.setStatus(ShippingRefundPolicyStatus.CANCELLED);
        policy.setUpdatedBy(username);
        ShippingRefundPolicy saved = shippingRefundPolicyRepository.save(policy);

        shippingRefundPolicyHistoryRepository.save(new ShippingRefundPolicyHistory(
                saved.getId(), "CANCEL", saved.getEffectiveFrom(), saved.getEffectiveTo(),
                username, "Hủy bỏ chính sách", saved.getStatus().name()
        ));

        return ResponseEntity.ok(saved);
    }

    @GetMapping("/shipping-refund-policies/{id}/history")
    public ResponseEntity<List<ShippingRefundPolicyHistory>> getPolicyHistory(@PathVariable Long id) {
        return ResponseEntity.ok(shippingRefundPolicyHistoryRepository.findByPolicyIdOrderByCreatedAtDesc(id));
    }
}

