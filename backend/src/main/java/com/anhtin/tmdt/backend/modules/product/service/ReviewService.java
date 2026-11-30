package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyReview;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyReviewRepository;
import com.anhtin.tmdt.backend.modules.common.dto.ReviewDTO;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.dto.ProductReviewSummaryDTO;
import com.anhtin.tmdt.backend.modules.product.dto.ReviewRequest;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.entity.ProductReview;
import com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductReviewRepository;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ReviewService {

    private static final int MAX_MEDIA_ITEMS = 5;

    @Autowired
    private ProductReviewRepository productReviewRepository;

    @Autowired
    private AgencyReviewRepository agencyReviewRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PrincipalIdentityHelper principalIdentityHelper;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // ========== Product Reviews ==========

    @Transactional
    public ReviewDTO createProductReview(@NonNull Long customerId, @NonNull Long productId, ReviewRequest request) {
        if (productReviewRepository.existsByProductIdAndCustomerId(productId, customerId)) {
            throw new RuntimeException("Bạn đã đánh giá sản phẩm này rồi");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Khách hàng không tồn tại"));

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setCustomer(customer);
        review.setReviewerType("USER");
        review.setReviewerId(customer.getId());
        review.setReviewerName(resolveUserDisplayName(customer));
        applyReviewFields(review, request);

        boolean verified = hasVerifiedPurchase(
                new PrincipalIdentityHelper.PrincipalIdentity("USER", customerId, customerId, null, customer.getUsername(), false),
                productId,
                request.getOrderId()
        );
        review.setVerifiedPurchase(verified);
        review = productReviewRepository.save(review);
        recalculateProductMetrics(productId);

        return toReviewDTO(review, null, true);
    }

    @Transactional
    public ReviewDTO createProductReview(Authentication authentication, @NonNull Long productId, ReviewRequest request) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            throw new RuntimeException("Vui lòng đăng nhập để đánh giá sản phẩm");
        }

        if (findExistingReview(productId, identity).isPresent()) {
            throw new RuntimeException("Bạn đã đánh giá sản phẩm này rồi");
        }

        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm không tồn tại"));

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setReviewerType(identity.principalType());
        review.setReviewerId(identity.principalId());
        review.setReviewerName(identity.displayName());
        if ("USER".equals(identity.principalType()) && identity.userId() != null) {
            userRepository.findById(identity.userId()).ifPresent(review::setCustomer);
        }

        applyReviewFields(review, request);
        review.setVerifiedPurchase(hasVerifiedPurchase(identity, productId, request.getOrderId()));

        review = productReviewRepository.save(review);
        recalculateProductMetrics(productId);

        return toReviewDTO(review, identity, false);
    }

    @Transactional
    public ReviewDTO updateProductReview(Authentication authentication, @NonNull Long reviewId, ReviewRequest request) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            throw new RuntimeException("Vui lòng đăng nhập để chỉnh sửa đánh giá");
        }
        ProductReview review = productReviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));

        if (!isOwner(review, identity) && !identity.isAdmin()) {
            throw new RuntimeException("Bạn không có quyền chỉnh sửa đánh giá này");
        }

        applyReviewFields(review, request);
        review.setUpdatedAt(LocalDateTime.now());
        if (!review.isVerifiedPurchase()) {
            review.setVerifiedPurchase(hasVerifiedPurchase(identity, review.getProduct().getId(), request.getOrderId()));
        }

        review = productReviewRepository.save(review);
        recalculateProductMetrics(review.getProduct().getId());

        return toReviewDTO(review, identity, false);
    }

    @Transactional
    public void deleteProductReview(Authentication authentication, @NonNull Long reviewId) {
        var identity = principalIdentityHelper.resolve(authentication);
        if (identity == null) {
            throw new RuntimeException("Vui lòng đăng nhập");
        }
        ProductReview review = productReviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));

        if (!isOwner(review, identity) && !identity.isAdmin()) {
            throw new RuntimeException("Bạn không có quyền xóa đánh giá này");
        }

        Long productId = review.getProduct().getId();
        productReviewRepository.delete(review);
        recalculateProductMetrics(productId);
    }

    public Page<ReviewDTO> getProductReviews(Long productId, Integer rating, Pageable pageable) {
        return getProductReviews(productId, rating, false, false, "newest", pageable, null);
    }

    @Transactional(readOnly = true)
    public Page<ReviewDTO> getProductReviews(
            Long productId,
            Integer rating,
            boolean verifiedOnly,
            boolean hasMedia,
            String sortBy,
            Pageable pageable,
            Authentication authentication
    ) {
        var identity = principalIdentityHelper.resolve(authentication);
        Sort sort = switch (sortBy != null ? sortBy.trim().toLowerCase() : "newest") {
            case "highest" -> Sort.by(Sort.Order.desc("rating"), Sort.Order.desc("createdAt"));
            case "lowest" -> Sort.by(Sort.Order.asc("rating"), Sort.Order.desc("createdAt"));
            default -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
        Pageable sortedPageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);

        return productReviewRepository
                .findVisibleReviews(productId, rating, verifiedOnly, hasMedia, sortedPageable)
                .map(r -> toReviewDTO(r, identity, false));
    }

    @Transactional(readOnly = true)
    public ProductReviewSummaryDTO getProductReviewSummary(Long productId, Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        ProductReviewSummaryDTO summary = new ProductReviewSummaryDTO();
        summary.setProductId(productId);

        List<Object[]> statsRows = productReviewRepository.getVisibleRatingStats(productId);
        double avg = 0.0;
        long total = 0L;
        if (!statsRows.isEmpty() && statsRows.get(0) != null) {
            Object[] row = statsRows.get(0);
            if (row[0] instanceof Number n) avg = Math.round(n.doubleValue() * 10.0) / 10.0;
            if (row[1] instanceof Number n) total = n.longValue();
        }
        summary.setAverageRating(avg);
        summary.setTotalReviews(total);
        summary.setVerifiedCount(productReviewRepository.countVisibleVerified(productId));
        summary.setWithMediaCount(productReviewRepository.countVisibleWithMedia(productId));

        Map<Integer, Long> countsByStar = new HashMap<>();
        for (Object[] row : productReviewRepository.getRatingBreakdownByProductId(productId)) {
            if (row[0] instanceof Number s && row[1] instanceof Number c) {
                countsByStar.put(s.intValue(), c.longValue());
            }
        }
        List<ProductReviewSummaryDTO.StarBreakdownItem> breakdown = new ArrayList<>();
        for (int star = 5; star >= 1; star--) {
            long c = countsByStar.getOrDefault(star, 0L);
            int pct = total > 0 ? (int) Math.round((c * 100.0) / total) : 0;
            breakdown.add(new ProductReviewSummaryDTO.StarBreakdownItem(star, c, pct));
        }
        summary.setBreakdown(breakdown);

        if (identity != null) {
            Optional<ProductReview> myReview = findExistingReview(productId, identity);
            myReview.ifPresent(r -> summary.setMyReview(toReviewDTO(r, identity, false)));
            summary.setCanReview(myReview.isEmpty());
            summary.setHasVerifiedPurchase(hasVerifiedPurchase(identity, productId, null));
        } else {
            summary.setCanReview(false);
            summary.setHasVerifiedPurchase(false);
        }
        return summary;
    }

    public Double getProductAverageRating(Long productId) {
        Double avg = productReviewRepository.getAverageRatingByProductId(productId);
        return avg != null ? Math.round(avg * 10.0) / 10.0 : 0.0;
    }

    // ========== Admin Moderation ==========

    @Transactional(readOnly = true)
    public Page<ReviewDTO> getAdminReviews(
            Integer rating,
            ReviewStatus status,
            boolean unrepliedOnly,
            String search,
            Pageable pageable
    ) {
        return productReviewRepository
                .findAdminReviews(rating, status, unrepliedOnly, search != null ? search.trim() : "", pageable)
                .map(r -> toReviewDTO(r, null, true));
    }

    @Transactional
    public ReviewDTO replyToReview(Long reviewId, String adminReply, Authentication authentication) {
        var identity = principalIdentityHelper.resolve(authentication);
        ProductReview review = productReviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setAdminReply(adminReply != null ? adminReply.trim() : null);
        review.setRepliedAt(LocalDateTime.now());
        review.setRepliedBy(identity != null ? identity.displayName() : "Admin");
        review = productReviewRepository.save(review);
        return toReviewDTO(review, identity, true);
    }

    @Transactional
    public ReviewDTO updateReviewStatus(Long reviewId, ReviewStatus status) {
        ProductReview review = productReviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Đánh giá không tồn tại"));
        review.setStatus(status);
        review = productReviewRepository.save(review);
        recalculateProductMetrics(review.getProduct().getId());
        return toReviewDTO(review, null, true);
    }

    @Transactional
    public void recalculateProductMetrics(Long productId) {
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) return;
        List<Object[]> statsRows = productReviewRepository.getVisibleRatingStats(productId);
        double avg = 0.0;
        int count = 0;
        if (!statsRows.isEmpty() && statsRows.get(0) != null) {
            Object[] row = statsRows.get(0);
            if (row[0] instanceof Number n) avg = Math.round(n.doubleValue() * 10.0) / 10.0;
            if (row[1] instanceof Number n) count = n.intValue();
        }
        product.setAverageRating(avg);
        product.setReviewCount(count);
        productRepository.save(product);
    }

    // ========== Agency Reviews (preserved) ==========

    @Transactional
    public ReviewDTO createAgencyReview(@NonNull Long customerId, @NonNull Long agencyId, ReviewRequest request) {
        if (agencyReviewRepository.existsByAgencyIdAndCustomerId(agencyId, customerId)) {
            throw new RuntimeException("Bạn đã đánh giá đại lý này rồi");
        }

        Agency agency = agencyRepository.findById(agencyId)
                .orElseThrow(() -> new RuntimeException("Đại lý không tồn tại"));
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Khách hàng không tồn tại"));

        AgencyReview review = new AgencyReview();
        review.setAgency(agency);
        review.setCustomer(customer);
        review.setRating(request.getRating());
        review.setComment(request.getComment());

        review = agencyReviewRepository.save(review);

        return new ReviewDTO(review.getId(), agencyId, customerId,
                customer.getUsername(), review.getRating(), review.getComment(), review.getCreatedAt());
    }

    public Page<ReviewDTO> getAgencyReviews(Long agencyId, Pageable pageable) {
        return agencyReviewRepository.findByAgencyIdOrderByCreatedAtDesc(agencyId, pageable)
                .map(r -> new ReviewDTO(
                        r.getId(), agencyId, r.getCustomer().getId(),
                        r.getCustomer().getUsername(), r.getRating(), r.getComment(), r.getCreatedAt()
                ));
    }

    public Double getAgencyAverageRating(Long agencyId) {
        return agencyReviewRepository.getAverageRatingByAgencyId(agencyId);
    }

    // ========== Helpers ==========

    private void applyReviewFields(ProductReview review, ReviewRequest request) {
        review.setRating(request.getRating());
        review.setComment(request.getComment() != null ? request.getComment().trim() : null);
        review.setOrderId(request.getOrderId());
        if (request.getMediaUrls() != null) {
            List<String> cleaned = request.getMediaUrls().stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .limit(MAX_MEDIA_ITEMS)
                    .collect(Collectors.toList());
            try {
                review.setMediaUrlsJson(cleaned.isEmpty() ? null : objectMapper.writeValueAsString(cleaned));
            } catch (Exception e) {
                review.setMediaUrlsJson(null);
            }
        }
    }

    private Optional<ProductReview> findExistingReview(
            Long productId,
            PrincipalIdentityHelper.PrincipalIdentity identity
    ) {
        Optional<ProductReview> found = productReviewRepository
                .findFirstByProductIdAndReviewerTypeAndReviewerId(productId, identity.principalType(), identity.principalId());
        if (found.isPresent()) {
            return found;
        }
        if ("USER".equals(identity.principalType()) && identity.userId() != null) {
            return productReviewRepository.findFirstByProductIdAndCustomerId(productId, identity.userId());
        }
        return Optional.empty();
    }

    private boolean isOwner(ProductReview review, PrincipalIdentityHelper.PrincipalIdentity identity) {
        if (identity == null) return false;
        if (identity.principalType().equals(review.getReviewerType())
                && Objects.equals(identity.principalId(), review.getReviewerId())) {
            return true;
        }
        return "USER".equals(identity.principalType())
                && review.getCustomer() != null
                && Objects.equals(identity.userId(), review.getCustomer().getId());
    }

    private boolean hasVerifiedPurchase(
            PrincipalIdentityHelper.PrincipalIdentity identity,
            Long productId,
            Long orderId
    ) {
        if (orderId != null && orderRepository.existsCompletedPurchaseInOrder(orderId, productId)) {
            return true;
        }
        if (identity == null) return false;
        if (identity.userId() != null && orderRepository.existsCompletedPurchaseByUser(identity.userId(), productId)) {
            return true;
        }
        return identity.agencyId() != null && orderRepository.existsCompletedPurchaseByAgency(identity.agencyId(), productId);
    }

    private String resolveUserDisplayName(User user) {
        if (user.getOrganizationName() != null && !user.getOrganizationName().isBlank()) {
            return user.getOrganizationName();
        }
        if (user.getRepresentativeName() != null && !user.getRepresentativeName().isBlank()) {
            return user.getRepresentativeName();
        }
        return user.getUsername();
    }

    private List<String> parseMediaUrls(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private ReviewDTO toReviewDTO(
            ProductReview r,
            PrincipalIdentityHelper.PrincipalIdentity viewer,
            boolean includeProductMeta
    ) {
        Long productId = r.getProduct() != null ? r.getProduct().getId() : null;
        Long legacyCustomerId = r.getCustomer() != null ? r.getCustomer().getId() : r.getReviewerId();
        String displayName = r.getReviewerName();
        if ((displayName == null || displayName.isBlank()) && r.getCustomer() != null) {
            displayName = resolveUserDisplayName(r.getCustomer());
        }
        if (displayName == null || displayName.isBlank()) {
            displayName = "Người dùng";
        }

        ReviewDTO dto = new ReviewDTO(
                r.getId(),
                productId,
                legacyCustomerId,
                displayName,
                r.getRating(),
                r.getComment(),
                r.getCreatedAt()
        );
        dto.setReviewerType(r.getReviewerType() != null ? r.getReviewerType() : "USER");
        dto.setReviewerId(r.getReviewerId() != null ? r.getReviewerId() : legacyCustomerId);
        dto.setMediaUrls(parseMediaUrls(r.getMediaUrlsJson()));
        dto.setOrderId(r.getOrderId());
        dto.setVerifiedPurchase(r.isVerifiedPurchase());
        dto.setStatus(r.getStatus() != null ? r.getStatus().name() : ReviewStatus.VISIBLE.name());
        dto.setAdminReply(r.getAdminReply());
        dto.setRepliedAt(r.getRepliedAt());
        dto.setRepliedBy(r.getRepliedBy());
        dto.setUpdatedAt(r.getUpdatedAt());
        dto.setCanEdit(isOwner(r, viewer));

        if (includeProductMeta && r.getProduct() != null) {
            dto.setProductName(r.getProduct().getName());
            dto.setProductCode(r.getProduct().getProductCode());
            dto.setProductImageUrl(r.getProduct().getImageUrl());
        }
        return dto;
    }
}
