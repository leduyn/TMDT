package com.anhtin.tmdt.backend.modules.credit.entity;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "debt_payment_allocations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DebtPaymentAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transaction_id")
    private DebtTransaction transaction;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "debt_id", nullable = false)
    private AgencyDebt debt;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;

    @Builder.Default
    @Column(name = "payment_source_type", nullable = false, length = 50)
    private String paymentSourceType = "BANK_TRANSFER"; // BANK_TRANSFER, CASH, GUARANTEE_OFFSET, PREPAID_CREDIT, A_COIN

    @Column(name = "bank_name", length = 100)
    private String bankName;

    @Column(name = "bank_account_number", length = 100)
    private String bankAccountNumber;

    @Column(name = "bank_reference_code", length = 100)
    private String bankReferenceCode;

    @Column(name = "receipt_attachment_url", length = 500)
    private String receiptAttachmentUrl;

    @Builder.Default
    @Column(name = "allocated_amount", nullable = false)
    private Double allocatedAmount = 0.0;

    @Builder.Default
    @Column(name = "debt_remaining_before", nullable = false)
    private Double debtRemainingBefore = 0.0;

    @Builder.Default
    @Column(name = "debt_remaining_after", nullable = false)
    private Double debtRemainingAfter = 0.0;

    @Builder.Default
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    @JsonIgnore
    public DebtTransaction getTransaction() { return transaction; }

    @JsonIgnore
    public AgencyDebt getDebt() { return debt; }

    @JsonIgnore
    public Order getOrder() { return order; }

    @JsonProperty("transactionId")
    public Long getTransactionId() { return transaction != null ? transaction.getId() : null; }

    @JsonProperty("debtId")
    public Long getDebtId() { return debt != null ? debt.getId() : null; }

    @JsonProperty("orderId")
    public Long getOrderId() { return order != null ? order.getId() : null; }
}
