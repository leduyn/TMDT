package com.anhtin.tmdt.backend.modules.product.repository;

import com.anhtin.tmdt.backend.modules.product.entity.ProductTierPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface ProductTierPriceRepository extends JpaRepository<ProductTierPrice, Long> {
    List<ProductTierPrice> findByProductIdOrderByQuantityAsc(Long productId);

    @Query("SELECT COUNT(DISTINCT ptp.quantity) > 0 FROM ProductTierPrice ptp WHERE ptp.productId = :productId AND ptp.quantity = :quantity")
    boolean existsByProductIdAndQuantity(@Param("productId") Long productId, @Param("quantity") Integer quantity);

    void deleteByProductId(Long productId);
}
