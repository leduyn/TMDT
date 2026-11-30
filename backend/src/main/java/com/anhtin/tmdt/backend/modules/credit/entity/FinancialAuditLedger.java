package com.anhtin.tmdt.backend.modules.credit.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "financial_audit_ledger")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class FinancialAuditLedger {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Builder.Default
    @Column(name = "posting_date", nullable = false)
    private LocalDateTime postingDate = LocalDateTime.now();

    @Column(name = "period_month", nullable = false, length = 7)
    private String periodMonth; // YYYY-MM

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @Column(name = "agency_code", length = 100)
    private String agencyCode;

    @Column(name = "agency_name", length = 255)
    private String agencyName;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(name = "customer_code", length = 100)
    private String customerCode;

    @Column(name = "customer_name", length = 255)
    private String customerName;

    @Column(name = "ref_type", nullable = false, length = 50)
    private String refType; // ORDER, DEBT_PAYMENT, ADJUSTMENT, SURCHARGE, GUARANTEE, RETURN

    @Column(name = "ref_id")
    private Long refId;

    @Column(name = "ref_code", length = 100)
    private String refCode;

    @Column(name = "job_category", length = 150)
    private String jobCategory;

    @Builder.Default
    @Column(name = "debt_delta", nullable = false)
    private Double debtDelta = 0.0;

    @Builder.Default
    @Column(name = "net_revenue_delta", nullable = false)
    private Double netRevenueDelta = 0.0;

    @Builder.Default
    @Column(name = "cash_inflow_delta", nullable = false)
    private Double cashInflowDelta = 0.0;

    @Builder.Default
    @Column(name = "non_cash_offset_delta", nullable = false)
    private Double nonCashOffsetDelta = 0.0;

    @Builder.Default
    @Column(name = "accumulated_debt_balance", nullable = false)
    private Double accumulatedDebtBalance = 0.0;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Builder.Default
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (postingDate == null) postingDate = LocalDateTime.now();
        if (periodMonth == null && postingDate != null) {
            periodMonth = String.format("%04d-%02d", postingDate.getYear(), postingDate.getMonthValue());
        }
    }

    @JsonIgnore
    public Agency getAgency() { return agency; }

    @JsonIgnore
    public Customer getCustomer() { return customer; }

    @JsonProperty("agencyId")
    public Long getAgencyId() {
        return agency != null ? agency.getId() : null;
    }

    @JsonProperty("customerId")
    public Long getCustomerId() {
        return customer != null ? customer.getId() : null;
    }
}
