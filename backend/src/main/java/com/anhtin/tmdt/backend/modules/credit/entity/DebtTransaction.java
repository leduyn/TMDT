package com.anhtin.tmdt.backend.modules.credit.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "debt_transactions")
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class DebtTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "transaction_code", unique = true, nullable = false, length = 100)
    private String transactionCode;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(name = "agency_code", length = 100)
    private String agencyCode;

    @Column(name = "agency_name")
    private String agencyName;

    @Column(name = "customer_code", length = 100)
    private String customerCode;

    @Column(name = "customer_name")
    private String customerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false, length = 30)
    private DebtTransactionType transactionType;

    @Enumerated(EnumType.STRING)
    @Column(name = "debt_type", nullable = false, length = 30)
    private DebtTypeCategory debtType;

    @Column(name = "job_category", nullable = false, length = 100)
    private String jobCategory;

    @Column(nullable = false)
    private Double amount = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(name = "affects_revenue", nullable = false, length = 20)
    private ImpactType affectsRevenue = ImpactType.NONE;

    @Enumerated(EnumType.STRING)
    @Column(name = "affects_cash_inflow", nullable = false, length = 20)
    private ImpactType affectsCashInflow = ImpactType.NONE;

    @Column(name = "agency_type_snapshot", length = 20)
    private String agencyTypeSnapshot = "WHOLESALE";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TransactionStatus status = TransactionStatus.DRAFT;

    @Column(name = "payment_source_type", length = 50)
    private String paymentSourceType = "BANK_TRANSFER"; // BANK_TRANSFER, CASH, GUARANTEE_OFFSET, PREPAID_CREDIT, A_COIN

    @Column(name = "bank_name", length = 100)
    private String bankName;

    @Column(name = "bank_account_number", length = 100)
    private String bankAccountNumber;

    @Column(name = "bank_reference_code", length = 100)
    private String bankReferenceCode;

    @Column(name = "receipt_attachment_url", length = 500)
    private String receiptAttachmentUrl;

    @Column(name = "allocation_mode", length = 30)
    private String allocationMode = "FIFO"; // FIFO, SPECIFIC

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "target_debt_id")
    private Long targetDebtId;

    @Column(name = "is_from_mobile")
    private Boolean isFromMobile = false;

    @Column(columnDefinition = "TEXT")
    private String content;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "confirmed_at")
    private LocalDateTime confirmedAt;

    @Column(name = "confirmed_by", length = 100)
    private String confirmedBy;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTransactionCode() { return transactionCode; }
    public void setTransactionCode(String transactionCode) { this.transactionCode = transactionCode; }
    @JsonIgnore
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    @JsonIgnore
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public String getAgencyCode() { return agencyCode; }
    public void setAgencyCode(String agencyCode) { this.agencyCode = agencyCode; }
    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
    public String getCustomerCode() { return customerCode; }
    public void setCustomerCode(String customerCode) { this.customerCode = customerCode; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public DebtTransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(DebtTransactionType transactionType) { this.transactionType = transactionType; }
    public DebtTypeCategory getDebtType() { return debtType; }
    public void setDebtType(DebtTypeCategory debtType) { this.debtType = debtType; }
    public String getJobCategory() { return jobCategory; }
    public void setJobCategory(String jobCategory) { this.jobCategory = jobCategory; }
    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }
    public ImpactType getAffectsRevenue() { return affectsRevenue; }
    public void setAffectsRevenue(ImpactType affectsRevenue) { this.affectsRevenue = affectsRevenue; }
    public ImpactType getAffectsCashInflow() { return affectsCashInflow; }
    public void setAffectsCashInflow(ImpactType affectsCashInflow) { this.affectsCashInflow = affectsCashInflow; }
    public String getAgencyTypeSnapshot() { return agencyTypeSnapshot; }
    public void setAgencyTypeSnapshot(String agencyTypeSnapshot) { this.agencyTypeSnapshot = agencyTypeSnapshot; }
    public TransactionStatus getStatus() { return status; }
    public void setStatus(TransactionStatus status) { this.status = status; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getRejectReason() { return rejectReason; }
    public void setRejectReason(String rejectReason) { this.rejectReason = rejectReason; }

    public String getPaymentSourceType() { return paymentSourceType; }
    public void setPaymentSourceType(String paymentSourceType) { this.paymentSourceType = paymentSourceType; }
    public String getBankName() { return bankName; }
    public void setBankName(String bankName) { this.bankName = bankName; }
    public String getBankAccountNumber() { return bankAccountNumber; }
    public void setBankAccountNumber(String bankAccountNumber) { this.bankAccountNumber = bankAccountNumber; }
    public String getBankReferenceCode() { return bankReferenceCode; }
    public void setBankReferenceCode(String bankReferenceCode) { this.bankReferenceCode = bankReferenceCode; }
    public String getReceiptAttachmentUrl() { return receiptAttachmentUrl; }
    public void setReceiptAttachmentUrl(String receiptAttachmentUrl) { this.receiptAttachmentUrl = receiptAttachmentUrl; }
    public String getAllocationMode() { return allocationMode; }
    public void setAllocationMode(String allocationMode) { this.allocationMode = allocationMode; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public Long getTargetDebtId() { return targetDebtId; }
    public void setTargetDebtId(Long targetDebtId) { this.targetDebtId = targetDebtId; }
    public Boolean getIsFromMobile() { return isFromMobile; }
    public void setIsFromMobile(Boolean isFromMobile) { this.isFromMobile = isFromMobile; }
    public LocalDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(LocalDateTime confirmedAt) { this.confirmedAt = confirmedAt; }
    public String getConfirmedBy() { return confirmedBy; }
    public void setConfirmedBy(String confirmedBy) { this.confirmedBy = confirmedBy; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    @Transient
    @JsonProperty("agencyId")
    public Long getAgencyId() { return agency != null ? agency.getId() : null; }

    @Transient
    @JsonProperty("customerId")
    public Long getCustomerId() { return customer != null ? customer.getId() : null; }
}

