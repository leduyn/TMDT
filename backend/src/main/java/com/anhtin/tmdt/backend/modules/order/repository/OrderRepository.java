package com.anhtin.tmdt.backend.modules.order.repository;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerId(Long customerId);
    List<Order> findByAgencyId(Long agencyId);
    List<Order> findByAgencyIdOrderByOrderDateDesc(Long agencyId);
    List<Order> findByCustomerIdOrderByOrderDateDesc(Long customerId);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o " +
           "WHERE o.agency.id = :agencyId " +
           "AND o.status IN :statuses " +
           "AND (:excludeOrderId IS NULL OR o.id != :excludeOrderId)")
    Double sumPendingOrdersAmount(
        @Param("agencyId") Long agencyId,
        @Param("statuses") Collection<String> statuses,
        @Param("excludeOrderId") Long excludeOrderId
    );

    @Query("SELECT o FROM Order o WHERE o.status = 'PENDING_PAYMENT' AND o.orderDate < :expiryTime")
    List<Order> findPendingPaymentOrdersBefore(@Param("expiryTime") LocalDateTime expiryTime);

    @Query("SELECT o FROM Order o WHERE (o.status = 'PENDING_CONFIRMATION' OR o.status = 'PENDING_APPROVAL') AND o.autoCancelAt IS NOT NULL AND o.autoCancelAt <= :now")
    List<Order> findExpired2HourOrders(@Param("now") LocalDateTime now);

    long countByCustomerId(Long customerId);
    long countByAgencyId(Long agencyId);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.agency.id = :agencyId AND o.status = 'COMPLETED'")
    Double sumTotalAmountByAgencyIdAndStatusCompleted(@Param("agencyId") Long agencyId);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.customer.id = :customerId AND o.status = 'COMPLETED'")
    Double sumTotalAmountByCustomerIdAndStatusCompleted(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status = 'COMPLETED'")
    Double sumTotalAmountByStatusCompleted();

    long countByStatus(String status);

    List<Order> findTop5ByOrderByOrderDateDesc();

    List<Order> findTop5ByAgencyIdOrderByOrderDateDesc(Long agencyId);

    List<Order> findTop5ByCustomerIdOrderByOrderDateDesc(Long customerId);

    @Query("SELECT o.status, COUNT(o) FROM Order o GROUP BY o.status")
    List<Object[]> countByStatusGrouped();

    @Query("SELECT COUNT(oi) > 0 FROM OrderItem oi JOIN oi.order o LEFT JOIN o.customer c LEFT JOIN o.createdBy cb WHERE oi.product.id = :productId AND o.status = 'COMPLETED' AND (c.userId = :userId OR cb.id = :userId)")
    boolean existsCompletedPurchaseByUser(@Param("userId") Long userId, @Param("productId") Long productId);

    @Query("SELECT COUNT(oi) > 0 FROM OrderItem oi JOIN oi.order o WHERE oi.product.id = :productId AND o.status = 'COMPLETED' AND o.agency.id = :agencyId")
    boolean existsCompletedPurchaseByAgency(@Param("agencyId") Long agencyId, @Param("productId") Long productId);

    @Query("SELECT COUNT(oi) > 0 FROM OrderItem oi JOIN oi.order o WHERE o.id = :orderId AND oi.product.id = :productId AND o.status = 'COMPLETED'")
    boolean existsCompletedPurchaseInOrder(@Param("orderId") Long orderId, @Param("productId") Long productId);

    @Query("SELECT oi.product.id, o.status, COALESCE(SUM(oi.quantity), 0) " +
           "FROM OrderItem oi JOIN oi.order o " +
           "WHERE oi.product.id IN :productIds " +
           "AND o.status IN ('NEW', 'PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'SHIPPING') " +
           "AND (:warehouseId IS NULL OR o.warehouseId = :warehouseId OR (o.warehouseId IS NULL AND :includeNullWarehouse = true)) " +
           "AND NOT EXISTS (" +
           "  SELECT d.id FROM InventoryDocument d " +
           "  WHERE d.orderId = o.id " +
           "  AND d.docType = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType.EXPORT " +
           "  AND d.status = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus.COMPLETED" +
           ") " +
           "GROUP BY oi.product.id, o.status")
    List<Object[]> sumReservedByProductIdsAndStatus(
            @Param("productIds") java.util.Collection<Long> productIds,
            @Param("warehouseId") Long warehouseId,
            @Param("includeNullWarehouse") boolean includeNullWarehouse
    );

    @Query("SELECT o FROM Order o WHERE o.agency IS NOT NULL AND o.status IN :statuses AND o.orderDate >= :startDate AND o.orderDate <= :endDate ORDER BY o.orderDate ASC")
    List<Order> findEligibleAgencyOrdersInPeriod(
            @Param("statuses") Collection<String> statuses,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("SELECT o.id, o.status, o.orderDate, o.warehouseId, oi.quantity, " +
           "COALESCE(c.organizationName, c.receiverName), a.name " +
           "FROM OrderItem oi JOIN oi.order o LEFT JOIN o.customer c LEFT JOIN o.agency a " +
           "WHERE oi.product.id = :productId " +
           "AND o.status IN ('NEW', 'PENDING', 'PENDING_PAYMENT', 'PROCESSING', 'SHIPPING') " +
           "AND (:warehouseId IS NULL OR o.warehouseId = :warehouseId OR (o.warehouseId IS NULL AND :includeNullWarehouse = true)) " +
           "AND NOT EXISTS (" +
           "  SELECT d.id FROM InventoryDocument d " +
           "  WHERE d.orderId = o.id " +
           "  AND d.docType = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType.EXPORT " +
           "  AND d.status = com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus.COMPLETED" +
           ") " +
           "ORDER BY o.orderDate DESC, o.id DESC")
    List<Object[]> findReservedOrdersForProduct(
            @Param("productId") Long productId,
            @Param("warehouseId") Long warehouseId,
            @Param("includeNullWarehouse") boolean includeNullWarehouse
    );
}
