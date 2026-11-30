package com.anhtin.tmdt.backend.modules.product.dto;

import com.anhtin.tmdt.backend.modules.common.dto.ReviewDTO;
import java.util.ArrayList;
import java.util.List;

public class ProductReviewSummaryDTO {
    private Long productId;
    private double averageRating;
    private long totalReviews;
    private long verifiedCount;
    private long withMediaCount;
    private List<StarBreakdownItem> breakdown = new ArrayList<>();
    private ReviewDTO myReview;
    private boolean canReview;
    private boolean hasVerifiedPurchase;

    public static class StarBreakdownItem {
        private int star;
        private long count;
        private int percent;

        public StarBreakdownItem() {}
        public StarBreakdownItem(int star, long count, int percent) {
            this.star = star;
            this.count = count;
            this.percent = percent;
        }

        public int getStar() { return star; }
        public void setStar(int star) { this.star = star; }
        public long getCount() { return count; }
        public void setCount(long count) { this.count = count; }
        public int getPercent() { return percent; }
        public void setPercent(int percent) { this.percent = percent; }
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public double getAverageRating() { return averageRating; }
    public void setAverageRating(double averageRating) { this.averageRating = averageRating; }

    public long getTotalReviews() { return totalReviews; }
    public void setTotalReviews(long totalReviews) { this.totalReviews = totalReviews; }

    public long getVerifiedCount() { return verifiedCount; }
    public void setVerifiedCount(long verifiedCount) { this.verifiedCount = verifiedCount; }

    public long getWithMediaCount() { return withMediaCount; }
    public void setWithMediaCount(long withMediaCount) { this.withMediaCount = withMediaCount; }

    public List<StarBreakdownItem> getBreakdown() { return breakdown; }
    public void setBreakdown(List<StarBreakdownItem> breakdown) { this.breakdown = breakdown; }

    public ReviewDTO getMyReview() { return myReview; }
    public void setMyReview(ReviewDTO myReview) { this.myReview = myReview; }

    public boolean isCanReview() { return canReview; }
    public void setCanReview(boolean canReview) { this.canReview = canReview; }

    public boolean isHasVerifiedPurchase() { return hasVerifiedPurchase; }
    public void setHasVerifiedPurchase(boolean hasVerifiedPurchase) { this.hasVerifiedPurchase = hasVerifiedPurchase; }
}
