package com.anhtin.tmdt.backend.modules.activationincentive.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "activation_incentive_ledger_entries", indexes = {
    @Index(name = "idx_act_inc_ledg_part", columnList = "participant_id"),
    @Index(name = "idx_act_inc_ledg_agency", columnList = "agency_id"),
    @Index(name = "idx_act_inc_ledg_date", columnList = "entryDate")
})
public class ActivationIncentiveLedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "participant_id", nullable = false)
    private ActivationIncentiveParticipant participant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @Column(name = "entry_date", nullable = false)
    private LocalDateTime entryDate; // Ngày tích lũy / ngày giao dịch

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private IncentiveLedgerType type; // ORDER, DEBT_INCREASE, DEBT_DECREASE

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "order_code", length = 50)
    private String orderCode;

    @Column(name = "debt_transaction_id")
    private Long debtTransactionId;

    @Column(name = "debt_code", length = 50)
    private String debtCode; // Mã công nợ

    @Column(nullable = false)
    private Double amount; // Giá trị (+ hoặc -)

    @Column(name = "accumulated_revenue_snapshot", nullable = false)
    private Double accumulatedRevenueSnapshot; // Doanh thu tích lũy sau phát sinh

    @Column(name = "buyer_code", length = 50)
    private String buyerCode; // Mã người mua (nếu có)

    @Column(name = "buyer_name", length = 255)
    private String buyerName; // Tên người mua (nếu có)

    @Column(length = 500)
    private String note; // Diễn giải / Hạng mục công việc

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public ActivationIncentiveLedgerEntry() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ActivationIncentiveParticipant getParticipant() { return participant; }
    public void setParticipant(ActivationIncentiveParticipant participant) { this.participant = participant; }

    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }

    public LocalDateTime getEntryDate() { return entryDate; }
    public void setEntryDate(LocalDateTime entryDate) { this.entryDate = entryDate; }

    public IncentiveLedgerType getType() { return type; }
    public void setType(IncentiveLedgerType type) { this.type = type; }

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public Long getDebtTransactionId() { return debtTransactionId; }
    public void setDebtTransactionId(Long debtTransactionId) { this.debtTransactionId = debtTransactionId; }

    public String getDebtCode() { return debtCode; }
    public void setDebtCode(String debtCode) { this.debtCode = debtCode; }

    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }

    public Double getAccumulatedRevenueSnapshot() { return accumulatedRevenueSnapshot; }
    public void setAccumulatedRevenueSnapshot(Double accumulatedRevenueSnapshot) { this.accumulatedRevenueSnapshot = accumulatedRevenueSnapshot; }

    public String getBuyerCode() { return buyerCode; }
    public void setBuyerCode(String buyerCode) { this.buyerCode = buyerCode; }

    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
