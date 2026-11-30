package com.anhtin.tmdt.backend.modules.product.controller;

import com.anhtin.tmdt.backend.modules.product.dto.ReviewRequest;
import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.common.dto.ReviewDTO;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import com.anhtin.tmdt.backend.modules.product.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    // ========== Product Reviews ==========

    /**
     * Khách hàng / Đại lý / Nhân viên đại lý đánh giá sản phẩm.
     */
    @PreAuthorize("isAuthenticated()")
    @PostMapping("/products/{productId}")
    public ResponseEntity<?> reviewProduct(
            @PathVariable @NonNull Long productId,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication) {
        try {
            ReviewDTO dto = reviewService.createProductReview(authentication, productId, request);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /**
     * Cập nhật đánh giá sản phẩm (chính chủ hoặc Admin).
     */
    @PreAuthorize("isAuthenticated()")
    @PutMapping("/{reviewId}")
    public ResponseEntity<?> updateProductReview(
            @PathVariable @NonNull Long reviewId,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication) {
        try {
            return ResponseEntity.ok(reviewService.updateProductReview(authentication, reviewId, request));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /**
     * Xóa đánh giá sản phẩm (chính chủ hoặc Admin).
     */
    @PreAuthorize("isAuthenticated()")
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<?> deleteProductReview(
            @PathVariable @NonNull Long reviewId,
            Authentication authentication) {
        try {
            reviewService.deleteProductReview(authentication, reviewId);
            return ResponseEntity.ok(new MessageResponse("Đã xóa đánh giá"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /**
     * Lấy đánh giá sản phẩm (phân trang, lọc số sao, có ảnh, đã mua hàng, sắp xếp).
     */
    @GetMapping("/products/{productId}")
    public ResponseEntity<Page<ReviewDTO>> getProductReviews(
            @PathVariable Long productId,
            @RequestParam(required = false) Integer rating,
            @RequestParam(defaultValue = "false") boolean verifiedOnly,
            @RequestParam(defaultValue = "false") boolean hasMedia,
            @RequestParam(defaultValue = "newest") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        return ResponseEntity.ok(
                reviewService.getProductReviews(
                        productId, rating, verifiedOnly, hasMedia, sortBy,
                        PageRequest.of(page, size), authentication));
    }

    /**
     * Thống kê tổng quan đánh giá + đánh giá của user hiện tại.
     */
    @GetMapping("/products/{productId}/summary")
    public ResponseEntity<?> getProductReviewSummary(
            @PathVariable Long productId,
            Authentication authentication) {
        return ResponseEntity.ok(reviewService.getProductReviewSummary(productId, authentication));
    }

    /**
     * Lấy điểm đánh giá trung bình sản phẩm.
     */
    @GetMapping("/products/{productId}/average")
    public ResponseEntity<?> getProductAvgRating(@PathVariable Long productId) {
        Double avg = reviewService.getProductAverageRating(productId);
        return ResponseEntity.ok(Map.of("productId", productId, "averageRating", avg));
    }

    // ========== Agency Reviews ==========

    /**
     * Khách hàng đánh giá Đại lý.
     */
    @PreAuthorize("hasRole('CUSTOMER')")
    @PostMapping("/agencies/{agencyId}")
    public ResponseEntity<?> reviewAgency(
            @PathVariable @NonNull Long agencyId,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication) {
        try {
            UserDetailsImpl user = (UserDetailsImpl) authentication.getPrincipal();
            Long userId = user.getId();
            if (userId == null) throw new RuntimeException("User ID not found");
            ReviewDTO dto = reviewService.createAgencyReview(userId, agencyId, request);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /**
     * Lấy đánh giá Đại lý (phân trang).
     */
    @GetMapping("/agencies/{agencyId}")
    public ResponseEntity<Page<ReviewDTO>> getAgencyReviews(
            @PathVariable Long agencyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(
                reviewService.getAgencyReviews(agencyId, PageRequest.of(page, size)));
    }

    /**
     * Lấy điểm đánh giá trung bình Đại lý.
     */
    @GetMapping("/agencies/{agencyId}/average")
    public ResponseEntity<?> getAgencyAvgRating(@PathVariable Long agencyId) {
        Double avg = reviewService.getAgencyAverageRating(agencyId);
        return ResponseEntity.ok(Map.of("agencyId", agencyId, "averageRating", avg));
    }
}
