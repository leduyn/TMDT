package com.anhtin.tmdt.backend.modules.inventory.repository;

import com.anhtin.tmdt.backend.modules.inventory.entity.WarehouseStock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseStockRepository extends JpaRepository<WarehouseStock, Long> {

    Optional<WarehouseStock> findByWarehouseIdAndProductId(Long warehouseId, Long productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ws FROM WarehouseStock ws WHERE ws.warehouse.id = :warehouseId AND ws.product.id = :productId")
    Optional<WarehouseStock> findForUpdate(@Param("warehouseId") Long warehouseId, @Param("productId") Long productId);

    @Query("SELECT COALESCE(SUM(ws.onHandQuantity), 0) FROM WarehouseStock ws WHERE ws.product.id = :productId")
    int sumOnHandByProductId(@Param("productId") Long productId);

    @Query("SELECT ws.warehouse.id, COUNT(DISTINCT ws.product.id), COALESCE(SUM(ws.onHandQuantity), 0) " +
           "FROM WarehouseStock ws GROUP BY ws.warehouse.id")
    List<Object[]> summarizeByWarehouse();

    @Query("SELECT ws.product.id, COALESCE(SUM(ws.onHandQuantity), 0), COALESCE(MAX(ws.minStockThreshold), 0) " +
           "FROM WarehouseStock ws " +
           "WHERE (:warehouseId IS NULL OR ws.warehouse.id = :warehouseId) " +
           "AND ws.product.id IN :productIds " +
           "GROUP BY ws.product.id")
    List<Object[]> sumOnHandAndThresholdByProductIds(
            @Param("warehouseId") Long warehouseId,
            @Param("productIds") Collection<Long> productIds
    );

    @Query("SELECT ws FROM WarehouseStock ws JOIN FETCH ws.warehouse w " +
           "WHERE ws.product.id = :productId ORDER BY w.isDefault DESC, w.id ASC")
    List<WarehouseStock> findByProductIdWithWarehouse(@Param("productId") Long productId);
}

