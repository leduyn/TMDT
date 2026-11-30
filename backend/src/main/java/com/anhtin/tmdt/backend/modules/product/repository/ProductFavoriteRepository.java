package com.anhtin.tmdt.backend.modules.product.repository;

import com.anhtin.tmdt.backend.modules.product.entity.ProductFavorite;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductFavoriteRepository extends JpaRepository<ProductFavorite, Long> {
    Optional<ProductFavorite> findByProductIdAndPrincipalTypeAndPrincipalId(
            Long productId, String principalType, Long principalId);

    boolean existsByProductIdAndPrincipalTypeAndPrincipalId(
            Long productId, String principalType, Long principalId);

    List<ProductFavorite> findByPrincipalTypeAndPrincipalIdOrderByCreatedAtDesc(
            String principalType, Long principalId);

    @Query("SELECT f.product.id FROM ProductFavorite f WHERE f.principalType = :principalType AND f.principalId = :principalId")
    List<Long> findProductIdsByPrincipal(
            @Param("principalType") String principalType,
            @Param("principalId") Long principalId);

    long countByProductId(Long productId);

    @Query("SELECT COUNT(DISTINCT f.product.id) FROM ProductFavorite f")
    long countDistinctFavoritedProducts();

    @Query(value = "SELECT COUNT(*) FROM (SELECT DISTINCT principal_type, principal_id FROM product_favorites) t", nativeQuery = true)
    long countDistinctPrincipals();

    @Query("SELECT f.product.id, COUNT(f) FROM ProductFavorite f GROUP BY f.product.id ORDER BY COUNT(f) DESC, f.product.id DESC")
    List<Object[]> findTopFavoritedProductCounts(Pageable pageable);

    @Query("SELECT f FROM ProductFavorite f JOIN FETCH f.product p LEFT JOIN FETCH p.category WHERE p.id = :productId ORDER BY f.createdAt DESC")
    List<ProductFavorite> findByProductIdWithProductOrderByCreatedAtDesc(@Param("productId") Long productId);

    @Query("SELECT f FROM ProductFavorite f JOIN FETCH f.product p LEFT JOIN FETCH p.category WHERE f.principalType = :principalType AND f.principalId IN :principalIds ORDER BY f.createdAt DESC")
    List<ProductFavorite> findByPrincipalTypeAndPrincipalIdInWithProductOrderByCreatedAtDesc(
            @Param("principalType") String principalType,
            @Param("principalIds") Collection<Long> principalIds);
}
