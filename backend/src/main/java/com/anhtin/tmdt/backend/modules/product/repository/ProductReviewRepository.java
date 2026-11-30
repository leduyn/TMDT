package com.anhtin.tmdt.backend.modules.product.repository;

import com.anhtin.tmdt.backend.modules.product.entity.ProductReview;
import com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductReviewRepository extends JpaRepository<ProductReview, Long> {
    Page<ProductReview> findByProductIdOrderByCreatedAtDesc(Long productId, Pageable pageable);
    Page<ProductReview> findByProductIdAndRatingOrderByCreatedAtDesc(Long productId, Integer rating, Pageable pageable);
    boolean existsByProductIdAndCustomerId(Long productId, Long customerId);

    boolean existsByProductIdAndReviewerTypeAndReviewerId(Long productId, String reviewerType, Long reviewerId);
    Optional<ProductReview> findFirstByProductIdAndReviewerTypeAndReviewerId(Long productId, String reviewerType, Long reviewerId);
    Optional<ProductReview> findFirstByProductIdAndCustomerId(Long productId, Long customerId);

    @Query("""
        SELECT r FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
          AND (:rating IS NULL OR r.rating = :rating)
          AND (:verifiedOnly = false OR r.verifiedPurchase = true)
          AND (:hasMedia = false OR (r.mediaUrlsJson IS NOT NULL AND r.mediaUrlsJson <> '' AND r.mediaUrlsJson <> '[]'))
        """)
    Page<ProductReview> findVisibleReviews(
            @Param("productId") Long productId,
            @Param("rating") Integer rating,
            @Param("verifiedOnly") boolean verifiedOnly,
            @Param("hasMedia") boolean hasMedia,
            Pageable pageable);

    @Query("""
        SELECT COALESCE(AVG(r.rating), 0), COUNT(r)
        FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
        """)
    List<Object[]> getVisibleRatingStats(@Param("productId") Long productId);

    @Query("""
        SELECT COALESCE(AVG(r.rating), 0)
        FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
        """)
    Double getAverageRatingByProductId(@Param("productId") Long productId);

    @Query("""
        SELECT r.rating, COUNT(r)
        FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
        GROUP BY r.rating
        """)
    List<Object[]> getRatingBreakdownByProductId(@Param("productId") Long productId);

    @Query("""
        SELECT COUNT(r) FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
          AND r.verifiedPurchase = true
        """)
    long countVisibleVerified(@Param("productId") Long productId);

    @Query("""
        SELECT COUNT(r) FROM ProductReview r
        WHERE r.product.id = :productId
          AND r.status = com.anhtin.tmdt.backend.modules.product.entity.ReviewStatus.VISIBLE
          AND r.mediaUrlsJson IS NOT NULL AND r.mediaUrlsJson <> '' AND r.mediaUrlsJson <> '[]'
        """)
    long countVisibleWithMedia(@Param("productId") Long productId);

    @Query("""
        SELECT r FROM ProductReview r
        LEFT JOIN r.product p
        WHERE (:rating IS NULL OR r.rating = :rating)
          AND (:status IS NULL OR r.status = :status)
          AND (:unrepliedOnly = false OR r.adminReply IS NULL OR r.adminReply = '')
          AND (:search = ''
               OR LOWER(COALESCE(p.name, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(p.productCode, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(r.reviewerName, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(r.comment, '')) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY r.createdAt DESC
        """)
    Page<ProductReview> findAdminReviews(
            @Param("rating") Integer rating,
            @Param("status") ReviewStatus status,
            @Param("unrepliedOnly") boolean unrepliedOnly,
            @Param("search") String search,
            Pageable pageable);
}
