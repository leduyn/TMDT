package com.anhtin.tmdt.backend.modules.rebate.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "agency_rebate_payments")
public class AgencyRebatePayment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "participant_id", nullable = false)
    private AgencyRebateParticipant participant;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 30)
    private RebatePaymentMethod paymentMethod; // DEBT_DEDUCTION, BANK_TRANSFER, CASH

    @Column(nullable = false)
    private Double amount;

    @Column(name = "debt_transaction_id")
    private Long debtTransactionId;

    @Column(name = "payment_reference", length = 100)
    private String paymentReference;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "approved_by", length = 100)
    private String approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt = LocalDateTime.now();

    @Column(nullable = false, length = 30)
    private String status = "COMPLETED";

    public AgencyRebatePayment() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateParticipant getParticipant() { return participant; }
    public void setParticipant(AgencyRebateParticipant participant) { this.participant = participant; }

    public RebatePaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(RebatePaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }

    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }

    public Long getDebtTransactionId() { return debtTransactionId; }
    public void setDebtTransactionId(Long debtTransactionId) { this.debtTransactionId = debtTransactionId; }

    public String getPaymentReference() { return paymentReference; }
    public void setPaymentReference(String paymentReference) { this.paymentReference = paymentReference; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getApprovedBy() { return approvedBy; }
    public void setApprovedBy(String approvedBy) { this.approvedBy = approvedBy; }

    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
