package com.anhtin.tmdt.backend.modules.order.dto;

import java.time.LocalDateTime;
import java.util.List;
import com.anhtin.tmdt.backend.modules.order.entity.OrderType;
import com.anhtin.tmdt.backend.modules.transporter.dto.OrderTransporterDTO;

public class OrderDTO {
    private Long id;
    private String orderCode;
    private Long customerId;
    private String customerCode;
    private String customerName;
    private Long agencyId;
    private String agencyName;
    private Double totalAmount;
    private Double discountAmount;
    private Double deliveryFee;
    private String status;
    private String orderType;
    private String shippingAddress;
    private String promotionCode;
    private Integer pointsRedeemed;
    private LocalDateTime orderDate;
    private List<OrderItemDTO> items;
    private Long priceListId;
    private String receiverType;
    private String paymentMethod;
    private String orderSource;
    private String createdByName;
    private Integer debtTermDays;
    private LocalDateTime updatedDate;
    private String invoiceName;
    private String invoiceTaxCode;
    private String invoiceAddress;
    private String invoiceEmail;
    private String customerStatus;
    private LocalDateTime desiredDeliveryDate;
    private OrderTransporterDTO transporter;
    private Long warehouseId;
    private String warehouseName;

    // V10 Fields
    private String blockingReasons;
    private String primaryCase;
    private Double overdueAmountSnapshot = 0.0;
    private Double overLimitAmountSnapshot = 0.0;
    private Integer debtTermDaysSnapshot = 0;
    private Boolean isShippingFeeSupported = false;
    private Double shippingFee = 0.0;
    private Double shippingRefundAmount = 0.0;
    private Long shippingRefundPolicyId;
    private String shippingRefundNote;
    private LocalDateTime autoCancelAt;
    private LocalDateTime appCancellableUntil;

    private String buyerName;
    private String buyerTaxCode;
    private String buyerAddress;
    private String buyerEmail;

    private String deliveryAddressName;
    private String deliveryContactName;
    private String deliveryPhone;
    private String deliveryType;
    private String deliveryNote;
    private String internalNote;
    private String appNote;
    private String cancelReason;

    private Boolean paymentNotified = false;
    private Double paymentNotifiedAmount;
    private LocalDateTime paymentNotifiedAt;
    private String paymentNoticeNote;

    // Real-time Credit snapshots for Order Details view
    private Double currentAvailableLimit = 0.0;
    private Double currentPeriodDebt = 0.0;
    private Double currentOverdueAmount = 0.0;
    private Double currentOverLimitAmount = 0.0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public String getCustomerCode() { return customerCode; }
    public void setCustomerCode(String customerCode) { this.customerCode = customerCode; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
    public Double getTotalAmount() { return totalAmount; }
    public void setTotalAmount(Double totalAmount) { this.totalAmount = totalAmount; }
    public Double getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(Double discountAmount) { this.discountAmount = discountAmount; }
    public Double getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(Double deliveryFee) { this.deliveryFee = deliveryFee; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getOrderType() { return orderType; }
    public void setOrderType(OrderType orderType) { this.orderType = orderType != null ? orderType.name() : null; }
    public void setOrderType(String orderType) { this.orderType = orderType; }
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    public String getPromotionCode() { return promotionCode; }
    public void setPromotionCode(String promotionCode) { this.promotionCode = promotionCode; }
    public Integer getPointsRedeemed() { return pointsRedeemed; }
    public void setPointsRedeemed(Integer pointsRedeemed) { this.pointsRedeemed = pointsRedeemed; }
    public LocalDateTime getOrderDate() { return orderDate; }
    public void setOrderDate(LocalDateTime orderDate) { this.orderDate = orderDate; }
    public List<OrderItemDTO> getItems() { return items; }
    public void setItems(List<OrderItemDTO> items) { this.items = items; }
    public Long getPriceListId() { return priceListId; }
    public void setPriceListId(Long priceListId) { this.priceListId = priceListId; }
    public String getReceiverType() { return receiverType; }
    public void setReceiverType(String receiverType) { this.receiverType = receiverType; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getOrderSource() { return orderSource; }
    public void setOrderSource(String orderSource) { this.orderSource = orderSource; }
    public String getCreatedByName() { return createdByName; }
    public void setCreatedByName(String createdByName) { this.createdByName = createdByName; }
    public Integer getDebtTermDays() { return debtTermDays; }
    public void setDebtTermDays(Integer debtTermDays) { this.debtTermDays = debtTermDays; }
    public LocalDateTime getUpdatedDate() { return updatedDate; }
    public void setUpdatedDate(LocalDateTime updatedDate) { this.updatedDate = updatedDate; }
    public String getInvoiceName() { return invoiceName; }
    public void setInvoiceName(String invoiceName) { this.invoiceName = invoiceName; }
    public String getInvoiceTaxCode() { return invoiceTaxCode; }
    public void setInvoiceTaxCode(String invoiceTaxCode) { this.invoiceTaxCode = invoiceTaxCode; }
    public String getInvoiceAddress() { return invoiceAddress; }
    public void setInvoiceAddress(String invoiceAddress) { this.invoiceAddress = invoiceAddress; }
    public String getInvoiceEmail() { return invoiceEmail; }
    public void setInvoiceEmail(String invoiceEmail) { this.invoiceEmail = invoiceEmail; }
    public String getCustomerStatus() { return customerStatus; }
    public void setCustomerStatus(String customerStatus) { this.customerStatus = customerStatus; }
    public LocalDateTime getDesiredDeliveryDate() { return desiredDeliveryDate; }
    public void setDesiredDeliveryDate(LocalDateTime desiredDeliveryDate) { this.desiredDeliveryDate = desiredDeliveryDate; }
    public OrderTransporterDTO getTransporter() { return transporter; }
    public void setTransporter(OrderTransporterDTO transporter) { this.transporter = transporter; }
    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }
    public String getWarehouseName() { return warehouseName; }
    public void setWarehouseName(String warehouseName) { this.warehouseName = warehouseName; }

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
    public String getCancelReason() { return cancelReason; }
    public void setCancelReason(String cancelReason) { this.cancelReason = cancelReason; }

    public Double getCurrentAvailableLimit() { return currentAvailableLimit; }
    public void setCurrentAvailableLimit(Double currentAvailableLimit) { this.currentAvailableLimit = currentAvailableLimit; }
    public Double getCurrentPeriodDebt() { return currentPeriodDebt; }
    public void setCurrentPeriodDebt(Double currentPeriodDebt) { this.currentPeriodDebt = currentPeriodDebt; }
    public Double getCurrentOverdueAmount() { return currentOverdueAmount; }
    public void setCurrentOverdueAmount(Double currentOverdueAmount) { this.currentOverdueAmount = currentOverdueAmount; }
    public Double getCurrentOverLimitAmount() { return currentOverLimitAmount; }
    public void setCurrentOverLimitAmount(Double currentOverLimitAmount) { this.currentOverLimitAmount = currentOverLimitAmount; }

    public Boolean getPaymentNotified() { return paymentNotified; }
    public void setPaymentNotified(Boolean paymentNotified) { this.paymentNotified = paymentNotified; }
    public Double getPaymentNotifiedAmount() { return paymentNotifiedAmount; }
    public void setPaymentNotifiedAmount(Double paymentNotifiedAmount) { this.paymentNotifiedAmount = paymentNotifiedAmount; }
    public LocalDateTime getPaymentNotifiedAt() { return paymentNotifiedAt; }
    public void setPaymentNotifiedAt(LocalDateTime paymentNotifiedAt) { this.paymentNotifiedAt = paymentNotifiedAt; }
    public String getPaymentNoticeNote() { return paymentNoticeNote; }
    public void setPaymentNoticeNote(String paymentNoticeNote) { this.paymentNoticeNote = paymentNoticeNote; }
}
