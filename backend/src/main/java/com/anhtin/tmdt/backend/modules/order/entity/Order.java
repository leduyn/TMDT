package com.anhtin.tmdt.backend.modules.order.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.transporter.entity.Trip;

@Entity
@Table(name = "orders")
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", length = 100)
    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id")
    private Agency agency;

    private Double totalAmount;
    
    private String status; 

    @Enumerated(EnumType.STRING)
    @Column(name = "order_type")
    private OrderType orderType; 

    private String shippingAddress;

    @Column(name = "promotion_code")
    private String promotionCode;

    @Column(name = "points_redeemed")
    private Integer pointsRedeemed = 0;

    @Column(name = "discount_amount")
    private Double discountAmount = 0.0;
    
    @Column(name = "delivery_fee")
    private Double deliveryFee = 0.0;
    
    @Column(name = "due_date")
    private LocalDateTime dueDate;

    @Column(name = "debt_term_days")
    private Integer debtTermDays;

    private LocalDateTime orderDate = LocalDateTime.now();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @Column(name = "price_list_id")
    private Long priceListId;

    @Column(name = "receiver_type")
    private String receiverType;

    @Column(name = "payment_method", length = 100)
    private String paymentMethod;

    @Column(name = "order_source", length = 100)
    private String orderSource;

    @Column(name = "invoice_name")
    private String invoiceName;

    @Column(name = "invoice_tax_code")
    private String invoiceTaxCode;

    @Column(name = "invoice_address", columnDefinition = "TEXT")
    private String invoiceAddress;

    @Column(name = "invoice_email")
    private String invoiceEmail;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

    @Column(name = "desired_delivery_date")
    private LocalDateTime desiredDeliveryDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id")
    private Trip trip;

    @Column(name = "cancel_reason")
    private String cancelReason;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "updated_date")
    private LocalDateTime updatedDate = LocalDateTime.now();

    @Column(name = "warehouse_id")
    private Long warehouseId;

    // --- V10 Credit Alignment Fields ---
    @Column(name = "blocking_reasons", columnDefinition = "TEXT")
    private String blockingReasons;

    @Column(name = "primary_case", length = 50)
    private String primaryCase;

    @Column(name = "overdue_amount_snapshot")
    private Double overdueAmountSnapshot = 0.0;

    @Column(name = "over_limit_amount_snapshot")
    private Double overLimitAmountSnapshot = 0.0;

    @Column(name = "debt_term_days_snapshot")
    private Integer debtTermDaysSnapshot = 0;

    @Column(name = "is_shipping_fee_supported")
    private Boolean isShippingFeeSupported = false;

    @Column(name = "shipping_fee")
    private Double shippingFee = 0.0;

    @Column(name = "shipping_refund_amount")
    private Double shippingRefundAmount = 0.0;

    @Column(name = "shipping_refund_policy_id")
    private Long shippingRefundPolicyId;

    @Column(name = "shipping_refund_note")
    private String shippingRefundNote;

    @Column(name = "auto_cancel_at")
    private LocalDateTime autoCancelAt;

    @Column(name = "app_cancellable_until")
    private LocalDateTime appCancellableUntil;

    @Column(name = "buyer_name")
    private String buyerName;

    @Column(name = "buyer_tax_code", length = 50)
    private String buyerTaxCode;

    @Column(name = "buyer_address", columnDefinition = "TEXT")
    private String buyerAddress;

    @Column(name = "buyer_email")
    private String buyerEmail;

    @Column(name = "delivery_address_name")
    private String deliveryAddressName;

    @Column(name = "delivery_contact_name", length = 100)
    private String deliveryContactName;

    @Column(name = "delivery_phone", length = 50)
    private String deliveryPhone;

    @Column(name = "delivery_type", length = 50)
    private String deliveryType;

    @Column(name = "delivery_note")
    private String deliveryNote;

    @Column(name = "internal_note", columnDefinition = "TEXT")
    private String internalNote;

    @Column(name = "app_note", columnDefinition = "TEXT")
    private String appNote;

    @Column(name = "payment_notified")
    private Boolean paymentNotified = false;

    @Column(name = "payment_notified_amount")
    private Double paymentNotifiedAmount;

    @Column(name = "payment_notified_at")
    private LocalDateTime paymentNotifiedAt;

    @Column(name = "payment_notice_note", columnDefinition = "TEXT")
    private String paymentNoticeNote;

    @PrePersist
    protected void onCreate() {
        if (orderDate == null) orderDate = LocalDateTime.now();
        if (updatedDate == null) updatedDate = LocalDateTime.now();
        if (orderCode == null || orderCode.trim().isEmpty()) {
            orderCode = "DH_" + System.currentTimeMillis();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedDate = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public OrderType getOrderType() { return orderType; }
    public void setOrderType(OrderType orderType) { this.orderType = orderType; }
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    public String getPromotionCode() { return promotionCode; }
    public void setPromotionCode(String promotionCode) { this.promotionCode = promotionCode; }
    public Integer getPointsRedeemed() { return pointsRedeemed; }
    public void setPointsRedeemed(Integer pointsRedeemed) { this.pointsRedeemed = pointsRedeemed; }
    public Double getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(Double discountAmount) { this.discountAmount = discountAmount; }
    public Double getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(Double deliveryFee) { this.deliveryFee = deliveryFee; }
    public LocalDateTime getDueDate() { return dueDate; }
    public void setDueDate(LocalDateTime dueDate) { this.dueDate = dueDate; }
    public Integer getDebtTermDays() { return debtTermDays; }
    public void setDebtTermDays(Integer debtTermDays) { this.debtTermDays = debtTermDays; }
    public LocalDateTime getOrderDate() { return orderDate; }
    public void setOrderDate(LocalDateTime orderDate) { this.orderDate = orderDate; }
    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }
    public Long getPriceListId() { return priceListId; }
    public void setPriceListId(Long priceListId) { this.priceListId = priceListId; }
    public String getReceiverType() { return receiverType; }
    public void setReceiverType(String receiverType) { this.receiverType = receiverType; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getOrderSource() { return orderSource; }
    public void setOrderSource(String orderSource) { this.orderSource = orderSource; }
    public String getInvoiceName() { return invoiceName; }
    public void setInvoiceName(String invoiceName) { this.invoiceName = invoiceName; }
    public String getInvoiceTaxCode() { return invoiceTaxCode; }
    public void setInvoiceTaxCode(String invoiceTaxCode) { this.invoiceTaxCode = invoiceTaxCode; }
    public String getInvoiceAddress() { return invoiceAddress; }
    public void setInvoiceAddress(String invoiceAddress) { this.invoiceAddress = invoiceAddress; }
    public String getInvoiceEmail() { return invoiceEmail; }
    public void setInvoiceEmail(String invoiceEmail) { this.invoiceEmail = invoiceEmail; }
    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getDesiredDeliveryDate() { return desiredDeliveryDate; }
    public void setDesiredDeliveryDate(LocalDateTime desiredDeliveryDate) { this.desiredDeliveryDate = desiredDeliveryDate; }
    public LocalDateTime getUpdatedDate() { return updatedDate; }
    public void setUpdatedDate(LocalDateTime updatedDate) { this.updatedDate = updatedDate; }
    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }
    public LocalDateTime getCancelledAt() { return cancelledAt; }
    public void setCancelledAt(LocalDateTime cancelledAt) { this.cancelledAt = cancelledAt; }
    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }

    public String getBlockingReasons() { return blockingReasons; }
    public void setBlockingReasons(String blockingReasons) { this.blockingReasons = blockingReasons; }
    public String getPrimaryCase() { return primaryCase; }
    public void setPrimaryCase(String primaryCase) { this.primaryCase = primaryCase; }
    public Double getOverdueAmountSnapshot() { return overdueAmountSnapshot; }
    public void setOverdueAmountSnapshot(Double overdueAmountSnapshot) { this.overdueAmountSnapshot = overdueAmountSnapshot; }
    public Double getOverLimitAmountSnapshot() { return overLimitAmountSnapshot; }
    public void setOverLimitAmountSnapshot(Double overLimitAmountSnapshot) { this.overLimitAmountSnapshot = overLimitAmountSnapshot; }
    public Integer getDebtTermDaysSnapshot() { return debtTermDaysSnapshot; }
    public void setDebtTermDaysSnapshot(Integer debtTermDaysSnapshot) { this.debtTermDaysSnapshot = debtTermDaysSnapshot; }
    public Boolean getIsShippingFeeSupported() { return isShippingFeeSupported; }
    public void setIsShippingFeeSupported(Boolean isShippingFeeSupported) { this.isShippingFeeSupported = isShippingFeeSupported; }
    public Double getShippingFee() { return shippingFee; }
    public void setShippingFee(Double shippingFee) { this.shippingFee = shippingFee; }
    public Double getShippingRefundAmount() { return shippingRefundAmount; }
    public void setShippingRefundAmount(Double shippingRefundAmount) { this.shippingRefundAmount = shippingRefundAmount; }
    public Long getShippingRefundPolicyId() { return shippingRefundPolicyId; }
    public void setShippingRefundPolicyId(Long shippingRefundPolicyId) { this.shippingRefundPolicyId = shippingRefundPolicyId; }
    public String getShippingRefundNote() { return shippingRefundNote; }
    public void setShippingRefundNote(String shippingRefundNote) { this.shippingRefundNote = shippingRefundNote; }
    public LocalDateTime getAutoCancelAt() { return autoCancelAt; }
    public void setAutoCancelAt(LocalDateTime autoCancelAt) { this.autoCancelAt = autoCancelAt; }
    public LocalDateTime getAppCancellableUntil() { return appCancellableUntil; }
    public void setAppCancellableUntil(LocalDateTime appCancellableUntil) { this.appCancellableUntil = appCancellableUntil; }
    public String getBuyerName() { return buyerName; }
    public void setBuyerName(String buyerName) { this.buyerName = buyerName; }
    public String getBuyerTaxCode() { return buyerTaxCode; }
    public void setBuyerTaxCode(String buyerTaxCode) { this.buyerTaxCode = buyerTaxCode; }
    public String getBuyerAddress() { return buyerAddress; }
    public void setBuyerAddress(String buyerAddress) { this.buyerAddress = buyerAddress; }
    public String getBuyerEmail() { return buyerEmail; }
    public void setBuyerEmail(String buyerEmail) { this.buyerEmail = buyerEmail; }
    public String getDeliveryAddressName() { return deliveryAddressName; }
    public void setDeliveryAddressName(String deliveryAddressName) { this.deliveryAddressName = deliveryAddressName; }
    public String getDeliveryContactName() { return deliveryContactName; }
    public void setDeliveryContactName(String deliveryContactName) { this.deliveryContactName = deliveryContactName; }
    public String getDeliveryPhone() { return deliveryPhone; }
    public void setDeliveryPhone(String deliveryPhone) { this.deliveryPhone = deliveryPhone; }
    public String getDeliveryType() { return deliveryType; }
    public void setDeliveryType(String deliveryType) { this.deliveryType = deliveryType; }
    public String getDeliveryNote() { return deliveryNote; }
    public void setDeliveryNote(String deliveryNote) { this.deliveryNote = deliveryNote; }
    public String getInternalNote() { return internalNote; }
    public void setInternalNote(String internalNote) { this.internalNote = internalNote; }
    public String getAppNote() { return appNote; }
    public void setAppNote(String appNote) { this.appNote = appNote; }

    public Boolean getPaymentNotified() { return paymentNotified; }
    public void setPaymentNotified(Boolean paymentNotified) { this.paymentNotified = paymentNotified; }
    public Double getPaymentNotifiedAmount() { return paymentNotifiedAmount; }
    public void setPaymentNotifiedAmount(Double paymentNotifiedAmount) { this.paymentNotifiedAmount = paymentNotifiedAmount; }
    public LocalDateTime getPaymentNotifiedAt() { return paymentNotifiedAt; }
    public void setPaymentNotifiedAt(LocalDateTime paymentNotifiedAt) { this.paymentNotifiedAt = paymentNotifiedAt; }
    public String getPaymentNoticeNote() { return paymentNoticeNote; }
    public void setPaymentNoticeNote(String paymentNoticeNote) { this.paymentNoticeNote = paymentNoticeNote; }
}
