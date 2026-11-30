package com.anhtin.tmdt.backend.modules.product.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.common.dto.ReviewDTO;
import com.anhtin.tmdt.backend.modules.product.dto.ReviewReplyRequest;
import com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus;
import com.anhtin.tmdt.backend.modules.product.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/admin/reviews")
@PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
public class AdminReviewController {

    @Autowired
    private ReviewService reviewService;

    @GetMapping
    public ResponseEntity<Page<ReviewDTO>> listReviews(
            @RequestParam(required = false) Integer rating,
            @RequestParam(required = false) ReviewStatus status,
            @RequestParam(defaultValue = "false") boolean unrepliedOnly,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(
                reviewService.getAdminReviews(rating, status, unrepliedOnly, search, PageRequest.of(page, size))
        );
    }

    @PutMapping("/{reviewId}/reply")
    public ResponseEntity<?> replyToReview(
            @PathVariable Long reviewId,
            @Valid @RequestBody ReviewReplyRequest request,
            Authentication authentication
    ) {
        try {
            return ResponseEntity.ok(reviewService.replyToReview(reviewId, request.getAdminReply(), authentication));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PatchMapping("/{reviewId}/status")
    public ResponseEntity<?> updateReviewStatus(
            @PathVariable Long reviewId,
            @RequestBody Map<String, String> body
    ) {
        try {
            String rawStatus = body.getOrDefault("status", "VISIBLE");
            ReviewStatus status = ReviewStatus.valueOf(rawStatus.trim().toUpperCase());
            return ResponseEntity.ok(reviewService.updateReviewStatus(reviewId, status));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(new MessageResponse("Trạng thái không hợp lệ (VISIBLE hoặc HIDDEN)"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/{reviewId}")
    public ResponseEntity<?> deleteReview(
            @PathVariable Long reviewId,
            Authentication authentication
    ) {
        try {
            reviewService.deleteProductReview(authentication, reviewId);
            return ResponseEntity.ok(Map.of("message", "Đã xóa đánh giá"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }
}
