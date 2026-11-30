package com.anhtin.tmdt.backend.modules.inventory.repository;

import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, Long> {

    @Query("SELECT t.product.id, COALESCE(SUM(t.quantityChange), 0) " +
           "FROM InventoryTransaction t " +
           "WHERE t.createdAt < :beforeDate " +
           "AND (:warehouseId IS NULL OR t.warehouse.id = :warehouseId) " +
           "AND t.product.id IN :productIds " +
           "GROUP BY t.product.id")
    List<Object[]> sumDeltaBefore(
            @Param("beforeDate") LocalDateTime beforeDate,
            @Param("warehouseId") Long warehouseId,
            @Param("productIds") Collection<Long> productIds
    );

    @Query("SELECT t.product.id, " +
           "COALESCE(SUM(CASE WHEN t.quantityChange > 0 THEN t.quantityChange ELSE 0 END), 0), " +
           "COALESCE(SUM(CASE WHEN t.quantityChange < 0 THEN -t.quantityChange ELSE 0 END), 0) " +
           "FROM InventoryTransaction t " +
           "WHERE t.createdAt >= :fromDate AND t.createdAt <= :toDate " +
           "AND (:warehouseId IS NULL OR t.warehouse.id = :warehouseId) " +
           "AND t.product.id IN :productIds " +
           "GROUP BY t.product.id")
    List<Object[]> sumPeriodInAndOut(
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("warehouseId") Long warehouseId,
            @Param("productIds") Collection<Long> productIds
    );

    @Query(
        value = "SELECT t FROM InventoryTransaction t JOIN FETCH t.warehouse w " +
                "WHERE t.product.id = :productId " +
                "AND (:warehouseId IS NULL OR w.id = :warehouseId) " +
                "ORDER BY t.createdAt DESC, t.id DESC",
        countQuery = "SELECT COUNT(t) FROM InventoryTransaction t " +
                "WHERE t.product.id = :productId " +
                "AND (:warehouseId IS NULL OR t.warehouse.id = :warehouseId)"
    )
    Page<InventoryTransaction> findProductLedger(
            @Param("productId") Long productId,
            @Param("warehouseId") Long warehouseId,
            Pageable pageable
    );
}

