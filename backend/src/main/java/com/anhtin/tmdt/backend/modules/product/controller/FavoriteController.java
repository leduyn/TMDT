package com.anhtin.tmdt.backend.modules.product.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import com.anhtin.tmdt.backend.modules.product.dto.FavoriteStatsDTO;
import com.anhtin.tmdt.backend.modules.product.service.FavoriteService;
import com.anhtin.tmdt.backend.security.services.AgencyAccessUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    @Autowired
    private FavoriteService favoriteService;

    @PreAuthorize("isAuthenticated()")
    @GetMapping
    public ResponseEntity<List<ProductDTO>> getMyFavorites(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            Authentication authentication
    ) {
        List<ProductDTO> result = favoriteService.getFavoriteProducts(authentication, agencyId, customerId);
        if (!AgencyAccessUtils.canViewPrices(authentication)) {
            AgencyAccessUtils.maskProductPrices(result);
        }
        return ResponseEntity.ok(result);
    }

    @PreAuthorize("isAuthenticated()")
    @GetMapping("/ids")
    public ResponseEntity<List<Long>> getMyFavoriteIds(Authentication authentication) {
        return ResponseEntity.ok(favoriteService.getFavoriteIds(authentication));
    }

    @PreAuthorize("isAuthenticated()")
    @PostMapping("/{productId}/toggle")
    public ResponseEntity<?> toggleFavorite(
            @PathVariable Long productId,
            Authentication authentication
    ) {
        try {
            return ResponseEntity.ok(favoriteService.toggleFavorite(productId, authentication));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("isAuthenticated()")
    @DeleteMapping("/{productId}")
    public ResponseEntity<?> removeFavorite(
            @PathVariable Long productId,
            Authentication authentication
    ) {
        favoriteService.removeFavorite(productId, authentication);
        return ResponseEntity.ok(Map.of("productId", productId, "favorited", false));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/stats/overview")
    public ResponseEntity<FavoriteStatsDTO.Overview> getOverviewStats(
            @RequestParam(defaultValue = "5") int limit
    ) {
        return ResponseEntity.ok(favoriteService.getOverviewStats(limit));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/stats/products/{productId}")
    public ResponseEntity<FavoriteStatsDTO.ProductStats> getProductStats(
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(favoriteService.getProductFavoriteStats(productId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY') or hasRole('AGENCY')")
    @GetMapping("/stats/customers/{customerId}")
    public ResponseEntity<FavoriteStatsDTO.PrincipalStats> getCustomerStats(
            @PathVariable Long customerId,
            Authentication authentication
    ) {
        FavoriteStatsDTO.PrincipalStats stats = favoriteService.getCustomerFavoriteStats(customerId, authentication);
        return ResponseEntity.ok(maskPrincipalPricesIfNeeded(stats, authentication));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY') or hasRole('AGENCY')")
    @GetMapping("/stats/agencies/{agencyId}")
    public ResponseEntity<FavoriteStatsDTO.PrincipalStats> getAgencyStats(
            @PathVariable Long agencyId,
            Authentication authentication
    ) {
        FavoriteStatsDTO.PrincipalStats stats = favoriteService.getAgencyFavoriteStats(agencyId, authentication);
        return ResponseEntity.ok(maskPrincipalPricesIfNeeded(stats, authentication));
    }

    private FavoriteStatsDTO.PrincipalStats maskPrincipalPricesIfNeeded(
            FavoriteStatsDTO.PrincipalStats stats,
            Authentication authentication
    ) {
        if (AgencyAccessUtils.canViewPrices(authentication) || stats.items().isEmpty()) {
            return stats;
        }
        List<FavoriteStatsDTO.FavoriteProductItem> maskedItems = stats.items().stream()
                .map(item -> new FavoriteStatsDTO.FavoriteProductItem(
                        item.productId(),
                        item.productCode(),
                        item.productName(),
                        item.imageUrl(),
                        item.categoryId(),
                        item.categoryName(),
                        null,
                        item.averageRating(),
                        item.reviewCount(),
                        item.favoriteCount(),
                        item.favoritedAt(),
                        item.actorLabel()
                ))
                .toList();
        return new FavoriteStatsDTO.PrincipalStats(
                stats.targetType(),
                stats.targetId(),
                stats.targetName(),
                stats.sourceScope(),
                stats.totalFavorites(),
                stats.uniqueProductCount(),
                stats.topCategories(),
                maskedItems
        );
    }
}
