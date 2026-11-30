package com.anhtin.tmdt.backend.modules.product.dto;

public class FavoriteToggleResponse {
    private Long productId;
    private boolean favorited;
    private int favoriteCount;

    public FavoriteToggleResponse() {}

    public FavoriteToggleResponse(Long productId, boolean favorited, int favoriteCount) {
        this.productId = productId;
        this.favorited = favorited;
        this.favoriteCount = favoriteCount;
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }

    public boolean isFavorited() { return favorited; }
    public void setFavorited(boolean favorited) { this.favorited = favorited; }

    public int getFavoriteCount() { return favoriteCount; }
    public void setFavoriteCount(int favoriteCount) { this.favoriteCount = favoriteCount; }
}
