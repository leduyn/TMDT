package com.anhtin.tmdt.backend.modules.rebate.entity;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "agency_rebate_ledger_entries")
public class AgencyRebateLedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "participant_id", nullable = false)
    private AgencyRebateParticipant participant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;

    @Column(name = "order_code", length = 50)
    private String orderCode;

    @Column(name = "entry_date", nullable = false)
    private LocalDateTime entryDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false, length = 20)
    private RebateTransactionType transactionType; // ORDER, RETURN

    @Column(name = "order_gross_amount")
    private Double orderGrossAmount = 0.0;

    @Column(name = "eligible_amount")
    private Double eligibleAmount = 0.0;

    @Column(name = "eligible_quantity")
    private Integer eligibleQuantity = 0;

    @Column(name = "excluded_amount")
    private Double excludedAmount = 0.0;

    @Column(name = "excluded_items_detail", columnDefinition = "TEXT")
    private String excludedItemsDetail;

    @Column(name = "buyer_code", length = 50)
    private String buyerCode;

    @Column(name = "buyer_name", length = 255)
    private String buyerName;

    @Column(length = 500)
    private String note;

    public AgencyRebateLedgerEntry() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateParticipant getParticipant() { return participant; }
    public void setParticipant(AgencyRebateParticipant participant) { this.participant = participant; }

    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public LocalDateTime getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDateTime entryDate) { this.entryDate = entryDate; }

    public RebateTransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(RebateTransactionType transactionType) { this.transactionType = transactionType; }

    public Double getOrderGrossAmount() { return orderGrossAmount != null ? orderGrossAmount : 0.0; }
    public void setOrderGrossAmount(Double orderGrossAmount) { this.orderGrossAmount = orderGrossAmount; }

    public Double getEligibleAmount() { return eligibleAmount != null ? eligibleAmount : 0.0; }
    public void setEligibleAmount(Double eligibleAmount) { this.eligibleAmount = eligibleAmount; }

    public Integer getEligibleQuantity() { return eligibleQuantity != null ? eligibleQuantity : 0; }
    public void setEligibleQuantity(Integer eligibleQuantity) { this.eligibleQuantity = eligibleQuantity; }

    public Double getExcludedAmount() { return excludedAmount != null ? excludedAmount : 0.0; }
    public void setExcludedAmount(Double excludedAmount) { this.excludedAmount = excludedAmount; }

    public String getExcludedItemsDetail() { return excludedItemsDetail; }
    public void setExcludedItemsDetail(String excludedItemsDetail) { this.excludedItemsDetail = excludedItemsDetail; }

    public String getBuyerCode() { return buyerCode; }
    public void setBuyerCode(String buyerCode) { this.buyerCode = buyerCode; }

    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
