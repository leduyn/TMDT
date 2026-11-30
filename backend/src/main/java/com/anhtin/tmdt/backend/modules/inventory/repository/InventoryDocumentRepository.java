package com.anhtin.tmdt.backend.modules.inventory.repository;

import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocument;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface InventoryDocumentRepository extends JpaRepository<InventoryDocument, Long> {

    boolean existsByCode(String code);

    Optional<InventoryDocument> findFirstByOrderIdAndDocTypeAndStatus(
            Long orderId, InventoryDocType docType, InventoryDocStatus status);

    List<InventoryDocument> findByOrderIdOrderByCreatedAtDesc(Long orderId);

    @Query("SELECT DISTINCT d.orderId FROM InventoryDocument d " +
           "WHERE d.orderId IN :orderIds AND d.docType = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType.EXPORT " +
           "AND d.status = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus.COMPLETED")
    List<Long> findExportedOrderIds(@Param("orderIds") Collection<Long> orderIds);

    @Query("SELECT DISTINCT d FROM InventoryDocument d " +
           "LEFT JOIN FETCH d.warehouse " +
           "LEFT JOIN FETCH d.targetWarehouse " +
           "LEFT JOIN FETCH d.items i " +
           "LEFT JOIN FETCH i.product " +
           "WHERE d.id = :id")
    Optional<InventoryDocument> findByIdWithDetails(@Param("id") Long id);

    @Query(
        value = "SELECT d FROM InventoryDocument d " +
                "LEFT JOIN FETCH d.warehouse w " +
                "LEFT JOIN FETCH d.targetWarehouse tw " +
                "WHERE (:docType IS NULL OR d.docType = :docType) " +
                "AND (:status IS NULL OR d.status = :status) " +
                "AND (:warehouseId IS NULL OR w.id = :warehouseId OR tw.id = :warehouseId) " +
                "AND d.docDate >= :fromDate " +
                "AND d.docDate <= :toDate " +
                "AND (:searchPattern = '' OR LOWER(d.code) LIKE :searchPattern OR LOWER(COALESCE(d.note, '')) LIKE :searchPattern)",
        countQuery = "SELECT COUNT(d) FROM InventoryDocument d " +
                "LEFT JOIN d.warehouse w " +
                "LEFT JOIN d.targetWarehouse tw " +
                "WHERE (:docType IS NULL OR d.docType = :docType) " +
                "AND (:status IS NULL OR d.status = :status) " +
                "AND (:warehouseId IS NULL OR w.id = :warehouseId OR tw.id = :warehouseId) " +
                "AND d.docDate >= :fromDate " +
                "AND d.docDate <= :toDate " +
                "AND (:searchPattern = '' OR LOWER(d.code) LIKE :searchPattern OR LOWER(COALESCE(d.note, '')) LIKE :searchPattern)"
    )
    Page<InventoryDocument> searchDocuments(
            @Param("docType") InventoryDocType docType,
            @Param("status") InventoryDocStatus status,
            @Param("warehouseId") Long warehouseId,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );
}

