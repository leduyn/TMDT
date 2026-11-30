package com.anhtin.tmdt.backend.modules.inventory.dto;

import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocStatus;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryDocType;
import com.anhtin.tmdt.backend.modules.inventory.entity.InventoryReasonType;

import java.time.LocalDateTime;
import java.util.List;

public final class InventoryDocumentDTO {

    private InventoryDocumentDTO() {}

    public record ItemView(
            Long id,
            Long productId,
            String productCode,
            String productName,
            String imageUrl,
            Integer quantity,
            Double unitCost,
            Integer beforeQuantity,
            Integer afterQuantity,
            String note
    ) {}

    public record DocumentSummary(
            Long id,
            String code,
            InventoryDocType docType,
            InventoryReasonType reasonType,
            Long warehouseId,
            String warehouseName,
            Long targetWarehouseId,
            String targetWarehouseName,
            Long orderId,
            InventoryDocStatus status,
            LocalDateTime docDate,
            String note,
            String createdByName,
            String confirmedByName,
            LocalDateTime confirmedAt,
            LocalDateTime createdAt,
            int itemCount,
            int totalQuantity
    ) {}

    public record DocumentDetail(
            Long id,
            String code,
            InventoryDocType docType,
            InventoryReasonType reasonType,
            Long warehouseId,
            String warehouseName,
            Long targetWarehouseId,
            String targetWarehouseName,
            Long orderId,
            InventoryDocStatus status,
            LocalDateTime docDate,
            String note,
            String createdByName,
            String confirmedByName,
            LocalDateTime confirmedAt,
            LocalDateTime createdAt,
            List<ItemView> items
    ) {}

    public static class CreateItemRequest {
        private Long productId;
        private Integer quantity;
        private Double unitCost;
        private String note;

        public Long getProductId() { return productId; }
        public void setProductId(Long productId) { this.productId = productId; }
        public Integer getQuantity() { return quantity; }
        public void setQuantity(Integer quantity) { this.quantity = quantity; }
        public Double getUnitCost() { return unitCost; }
        public void setUnitCost(Double unitCost) { this.unitCost = unitCost; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public static class CreateRequest {
        private InventoryDocType docType;
        private InventoryReasonType reasonType;
        private Long warehouseId;
        private Long targetWarehouseId;
        private Long orderId;
        private LocalDateTime docDate;
        private String note;
        private Boolean confirmImmediately;
        private List<CreateItemRequest> items;

        public InventoryDocType getDocType() { return docType; }
        public void setDocType(InventoryDocType docType) { this.docType = docType; }
        public InventoryReasonType getReasonType() { return reasonType; }
        public void setReasonType(InventoryReasonType reasonType) { this.reasonType = reasonType; }
        public Long getWarehouseId() { return warehouseId; }
        public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }
        public Long getTargetWarehouseId() { return targetWarehouseId; }
        public void setTargetWarehouseId(Long targetWarehouseId) { this.targetWarehouseId = targetWarehouseId; }
        public Long getOrderId() { return orderId; }
        public void setOrderId(Long orderId) { this.orderId = orderId; }
        public LocalDateTime getDocDate() { return docDate; }
        public void setDocDate(LocalDateTime docDate) { this.docDate = docDate; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
        public Boolean getConfirmImmediately() { return confirmImmediately; }
        public void setConfirmImmediately(Boolean confirmImmediately) { this.confirmImmediately = confirmImmediately; }
        public List<CreateItemRequest> getItems() { return items; }
        public void setItems(List<CreateItemRequest> items) { this.items = items; }
    }
}

