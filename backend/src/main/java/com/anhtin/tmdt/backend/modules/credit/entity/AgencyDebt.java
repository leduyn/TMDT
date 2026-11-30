package com.anhtin.tmdt.backend.modules.credit.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "agency_debts")
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class AgencyDebt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = true)
    private Customer customer;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = true)
    private Order order;

    // Thông tin đại lý
    @Column(name = "agency_code")
    private String agencyCode;
    
    @Column(name = "agency_name")
    private String agencyName;

    // Thông tin khách hàng
    @Column(name = "customer_code")
    private String customerCode;

    @Column(name = "customer_name")
    private String customerName;

    @Column(name = "customer_level")
    private String customerLevel;

    @Column(name = "debt_code", unique = true, nullable = false)
    private String debtCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "debt_type", nullable = false)
    private DebtType debtType;

    @Column(name = "job_category")
    private String jobCategory;

    @Column(name = "debt_term_days", nullable = false)
    private Integer debtTermDays;

    @Column(name = "value", nullable = false)
    private Double value = 0.0;

    @Column(name = "paid_value", nullable = false)
    private Double paidValue = 0.0;

    /** Cấn trừ Tiền bảo lãnh (TBL) */
    @Column(name = "guarantee_offset_value", nullable = false)
    private Double guaranteeOffsetValue = 0.0;

    /** Khôi phục Tiền bảo lãnh (TBL) */
    @Column(name = "guarantee_restored_value", nullable = false)
    private Double guaranteeRestoredValue = 0.0;

    /** Khoản Người mua nợ Khách hàng do cấn trừ TBL */
    @Column(name = "buyer_debt_to_customer", nullable = false)
    private Double buyerDebtToCustomer = 0.0;

    /** Loại Khách hàng tại thời điểm phát sinh (WHOLESALE / RETAIL) */
    @Column(name = "agency_type_snapshot", length = 20)
    private String agencyTypeSnapshot = "WHOLESALE";

    @Column(name = "payment_date")
    private LocalDateTime paymentDate;

    @Column(name = "recording_date", nullable = false)
    private LocalDateTime recordingDate;

    @Column(name = "due_date", nullable = false)
    private LocalDateTime dueDate;

    @Column(name = "remaining_to_collect")
    private Double remainingToCollect = 0.0;

    @Column(name = "a_coin")
    private Integer aCoin = 0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    @JsonIgnore
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    @JsonIgnore
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    @JsonIgnore
    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }
    public String getAgencyCode() { return agencyCode; }
    public void setAgencyCode(String agencyCode) { this.agencyCode = agencyCode; }
    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
    public String getCustomerCode() { return customerCode; }
    public void setCustomerCode(String customerCode) { this.customerCode = customerCode; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getCustomerLevel() { return customerLevel; }
    public void setCustomerLevel(String customerLevel) { this.customerLevel = customerLevel; }
    public String getDebtCode() { return debtCode; }
    public void setDebtCode(String debtCode) { this.debtCode = debtCode; }
    public DebtType getDebtType() { return debtType; }
    public void setDebtType(DebtType debtType) { this.debtType = debtType; }
    public String getJobCategory() { return jobCategory; }
    public void setJobCategory(String jobCategory) { this.jobCategory = jobCategory; }
    public Integer getDebtTermDays() { return debtTermDays; }
    public void setDebtTermDays(Integer debtTermDays) { this.debtTermDays = debtTermDays; }
    public Double getValue() { return value; }
    public void setValue(Double value) { this.value = value; }
    public Double getPaidValue() { return paidValue; }
    public void setPaidValue(Double paidValue) { this.paidValue = paidValue; }
    public Double getGuaranteeOffsetValue() { return guaranteeOffsetValue; }
    public void setGuaranteeOffsetValue(Double guaranteeOffsetValue) { this.guaranteeOffsetValue = guaranteeOffsetValue; }
    public Double getGuaranteeRestoredValue() { return guaranteeRestoredValue; }
    public void setGuaranteeRestoredValue(Double guaranteeRestoredValue) { this.guaranteeRestoredValue = guaranteeRestoredValue; }
    public Double getBuyerDebtToCustomer() { return buyerDebtToCustomer; }
    public void setBuyerDebtToCustomer(Double buyerDebtToCustomer) { this.buyerDebtToCustomer = buyerDebtToCustomer; }
    public String getAgencyTypeSnapshot() { return agencyTypeSnapshot; }
    public void setAgencyTypeSnapshot(String agencyTypeSnapshot) { this.agencyTypeSnapshot = agencyTypeSnapshot; }
    public LocalDateTime getPaymentDate() { return paymentDate; }
    public void setPaymentDate(LocalDateTime paymentDate) { this.paymentDate = paymentDate; }
    public LocalDateTime getRecordingDate() { return recordingDate; }
    public void setRecordingDate(LocalDateTime recordingDate) { this.recordingDate = recordingDate; }
    public LocalDateTime getDueDate() { return dueDate; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public Double getRemainingToCollect() { return remainingToCollect; }
    public void setRemainingToCollect(Double remainingToCollect) { this.remainingToCollect = remainingToCollect; }
    public Integer getaCoin() { return aCoin; }
    public void setaCoin(Integer aCoin) { this.aCoin = aCoin; }
    public Long getOrderId() { return order != null ? order.getId() : null; }

    @Transient
    @JsonProperty("agencyId")
    public Long getAgencyId() { return agency != null ? agency.getId() : null; }

    @Transient
    @JsonProperty("customerId")
    public Long getCustomerId() { return customer != null ? customer.getId() : null; }

    @PrePersist
    @PreUpdate
    public void updateRemaining() {
        if (value != null) {
            double pv = paidValue != null ? paidValue : 0.0;
            double gov = guaranteeOffsetValue != null ? guaranteeOffsetValue : 0.0;
            // Còn phải thu = Giá trị - Đã thanh toán - Cấn trừ TBL [BR-CN-GN-003]
            remainingToCollect = value - pv - gov;
        }
    }

    public enum DebtType {
        ORDER_VALUE,
        DELIVERY_FEE,
        INCREASE,
        DECREASE,
        PAYMENT,
        DEPOSIT,
        REFUND,
        HOLD,
        INTEREST
    }
}
