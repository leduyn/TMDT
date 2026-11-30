package com.anhtin.tmdt.backend.modules.product.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class FavoriteStatsDTO {

    private FavoriteStatsDTO() {}

    public record TopProductItem(
            Long productId,
            String productCode,
            String productName,
            String imageUrl,
            String categoryName,
            Double basePrice,
            long favoriteCount,
            Double averageRating,
            Integer reviewCount
    ) {}

    public record Overview(
            long totalFavorites,
            long favoritedProductCount,
            long uniquePrincipalCount,
            List<TopProductItem> topProducts
    ) {}

    public record FavoriteFanItem(
            String principalType,
            Long principalId,
            String displayName,
            String subLabel,
            Long customerId,
            Long agencyId,
            LocalDateTime favoritedAt
    ) {}

    public record ProductStats(
            Long productId,
            String productName,
            long favoriteCount,
            Map<String, Long> breakdownByType,
            List<FavoriteFanItem> fans
    ) {}

    public record CategoryStat(
            Long categoryId,
            String categoryName,
            long count
    ) {}

    public record FavoriteProductItem(
            Long productId,
            String productCode,
            String productName,
            String imageUrl,
            Long categoryId,
            String categoryName,
            Double basePrice,
            Double averageRating,
            Integer reviewCount,
            Integer favoriteCount,
            LocalDateTime favoritedAt,
            String actorLabel
    ) {}

    public record PrincipalStats(
            String targetType,
            Long targetId,
            String targetName,
            String sourceScope,
            long totalFavorites,
            long uniqueProductCount,
            List<CategoryStat> topCategories,
            List<FavoriteProductItem> items
    ) {}
}

