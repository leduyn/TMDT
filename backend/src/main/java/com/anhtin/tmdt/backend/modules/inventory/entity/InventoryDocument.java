package com.anhtin.tmdt.backend.modules.inventory.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
    name = "inventory_documents",
    indexes = {
        @Index(name = "idx_inv_doc_type_status", columnList = "doc_type, status, doc_date"),
        @Index(name = "idx_inv_doc_order", columnList = "order_id")
    }
)
public class InventoryDocument {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(name = "doc_type", nullable = false, length = 30)
    private InventoryDocType docType;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason_type", nullable = false, length = 40)
    private InventoryReasonType reasonType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "warehouse_id", nullable = false)
    private Warehouse warehouse;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_warehouse_id")
    private Warehouse targetWarehouse;

    @Column(name = "order_id")
    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private InventoryDocStatus status = InventoryDocStatus.DRAFT;

    @Column(name = "doc_date", nullable = false)
    private LocalDateTime docDate = LocalDateTime.now();

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "created_by_id")
    private Long createdById;

    @Column(name = "created_by_name", length = 255)
    private String createdByName;

    @Column(name = "confirmed_by_id")
    private Long confirmedById;

    @Column(name = "confirmed_by_name", length = 255)
    private String confirmedByName;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<InventoryDocumentItem> items = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public InventoryDocType getDocType() { return docType; }
    public void setDocType(InventoryDocType docType) { this.docType = docType; }
    public InventoryReasonType getReasonType() { return reasonType; }
    public void setReasonType(InventoryReasonType reasonType) { this.reasonType = reasonType; }
    public Warehouse getWarehouse() { return warehouse; }
    public void setWarehouse(Warehouse warehouse) { this.warehouse = warehouse; }
    public Warehouse getTargetWarehouse() { return targetWarehouse; }
    public void setTargetWarehouse(Warehouse targetWarehouse) { this.targetWarehouse = targetWarehouse; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public InventoryDocStatus getStatus() { return status; }
    public void setStatus(InventoryDocStatus status) { this.status = status; }
    public LocalDateTime getDocDate() { return docDate; }
    public void setDocDate(LocalDateTime docDate) { this.docDate = docDate; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Long getCreatedById() { return createdById; }
    public void setCreatedById(Long createdById) { this.createdById = createdById; }
    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }
    public Long getConfirmedById() { return confirmedById; }
    public void setConfirmedById(Long confirmedById) { this.confirmedById = confirmedById; }
    public String getConfirmedByName() { return confirmedByName; }
    public void setConfirmedByName(String confirmedByName) { this.confirmedByName = confirmedByName; }
    public LocalDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(LocalDateTime confirmedAt) { this.confirmedAt = confirmedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public List<InventoryDocumentItem> getItems() { return items; }
    public void setItems(List<InventoryDocumentItem> items) { this.items = items; }
}

