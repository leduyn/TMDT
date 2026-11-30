package com.anhtin.tmdt.backend.modules.inventory.dto;

import java.time.LocalDateTime;
import java.util.List;

public final class InventoryReportDTO {

    private InventoryReportDTO() {}

    public record StockRow(
            Long productId,
            String productCode,
            String productName,
            String imageUrl,
            String categoryName,
            String unit,
            long openingQty,
            long inPeriodQty,
            long outPeriodQty,
            long periodNetQty,
            long periodClosingQty,
            long actualQty,
            long awaitingDeliveryQty,
            long pendingConfirmQty,
            long availableQty,
            int minStockThreshold,
            boolean lowStock
    ) {}

    public record StockSummary(
            long totalSkus,
            long totalOpeningQty,
            long totalInPeriodQty,
            long totalOutPeriodQty,
            long totalPeriodClosingQty,
            long totalActualQty,
            long totalAwaitingDeliveryQty,
            long totalPendingConfirmQty,
            long totalAvailableQty,
            long lowStockCount,
            long outOfStockCount
    ) {}

    public record StockReportPage(
            StockSummary summary,
            List<StockRow> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record ProductWarehouseBalance(
            Long warehouseId,
            String warehouseCode,
            String warehouseName,
            boolean isDefault,
            int onHandQty,
            int awaitingDeliveryQty,
            int pendingConfirmQty,
            int availableQty,
            int minStockThreshold
    ) {}

    public record PendingOrderRow(
            Long orderId,
            String status,
            String bucket,
            LocalDateTime orderDate,
            Long warehouseId,
            int quantity,
            String customerName,
            String agencyName
    ) {}

    public record ProductPendingOrders(
            Long productId,
            String productCode,
            String productName,
            long pendingConfirmQty,
            long awaitingDeliveryQty,
            List<PendingOrderRow> orders
    ) {}

    public record LedgerItem(
            Long id,
            Long warehouseId,
            String warehouseName,
            Long documentId,
            String documentCode,
            Long orderId,
            String txType,
            int quantityChange,
            int balanceAfter,
            String actorName,
            String note,
            LocalDateTime createdAt
    ) {}
}

