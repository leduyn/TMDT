package com.anhtin.tmdt.backend.modules.order.dto;

import java.util.List;

public class OrderRequest {
    private Long agencyId;
    private Long customerId;
    private NewCustomerInfo newCustomerInfo;
    private String shippingAddress;
    private List<OrderItemRequest> items;
    private String orderType;
    private String promotionCode;
    private Integer pointsToRedeem;
    private Double deliveryFee;
    private Integer debtTermDays;
    private String paymentMethod;
    private String orderSource;
    private String invoiceName;
    private String invoiceTaxCode;
    private String invoiceAddress;
    private String invoiceEmail;
    private String desiredDeliveryDate;
    private Long transporterId;
    private Long transporterRouteId;
    private Long vehicleId;
    private Long driverId;
    private Long warehouseId;

    // V10 Fields
    private Boolean isShippingFeeSupported = false;
    private Double shippingFee = 0.0;
    private Double shippingRefundAmount = 0.0;
    private Long shippingRefundPolicyId;
    private String shippingRefundNote;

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

    public static class NewCustomerInfo {
        private String name;
        private String phone;
        private String shippingAddress;
        private String receiverName;
        private String receiverPhone;
        private String invoiceName;
        private String invoiceTaxCode;
        private String invoiceAddress;
        private String invoiceEmail;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getShippingAddress() { return shippingAddress; }
        public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
        public String getReceiverName() { return receiverName; }
        public void setReceiverName(String receiverName) { this.receiverName = receiverName; }
        public String getReceiverPhone() { return receiverPhone; }
        public void setReceiverPhone(String receiverPhone) { this.receiverPhone = receiverPhone; }
        public String getInvoiceName() { return invoiceName; }
        public void setInvoiceName(String invoiceName) { this.invoiceName = invoiceName; }
        public String getInvoiceTaxCode() { return invoiceTaxCode; }
        public void setInvoiceTaxCode(String invoiceTaxCode) { this.invoiceTaxCode = invoiceTaxCode; }
        public String getInvoiceAddress() { return invoiceAddress; }
        public void setInvoiceAddress(String invoiceAddress) { this.invoiceAddress = invoiceAddress; }
        public String getInvoiceEmail() { return invoiceEmail; }
        public void setInvoiceEmail(String invoiceEmail) { this.invoiceEmail = invoiceEmail; }
    }

    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public NewCustomerInfo getNewCustomerInfo() { return newCustomerInfo; }
    public void setNewCustomerInfo(NewCustomerInfo newCustomerInfo) { this.newCustomerInfo = newCustomerInfo; }
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    public List<OrderItemRequest> getItems() { return items; }
    public void setItems(List<OrderItemRequest> items) { this.items = items; }
    public String getOrderType() { return orderType; }
    public void setOrderType(String orderType) { this.orderType = orderType; }
    public String getPromotionCode() { return promotionCode; }
    public void setPromotionCode(String promotionCode) { this.promotionCode = promotionCode; }
    public Integer getPointsToRedeem() { return pointsToRedeem; }
    public void setPointsToRedeem(Integer pointsToRedeem) { this.pointsToRedeem = pointsToRedeem; }
    public Double getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(Double deliveryFee) { this.deliveryFee = deliveryFee; }
    public Integer getDebtTermDays() { return debtTermDays; }
    public void setDebtTermDays(Integer debtTermDays) { this.debtTermDays = debtTermDays; }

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
    public String getDesiredDeliveryDate() { return desiredDeliveryDate; }
    public void setDesiredDeliveryDate(String desiredDeliveryDate) { this.desiredDeliveryDate = desiredDeliveryDate; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public Long getTransporterRouteId() { return transporterRouteId; }
    public void setTransporterRouteId(Long transporterRouteId) { this.transporterRouteId = transporterRouteId; }
    public Long getVehicleId() { return vehicleId; }
    public void setVehicleId(Long vehicleId) { this.vehicleId = vehicleId; }
    public Long getDriverId() { return driverId; }
    public void setDriverId(Long driverId) { this.driverId = driverId; }
    public Long getWarehouseId() { return warehouseId; }
    public void setWarehouseId(Long warehouseId) { this.warehouseId = warehouseId; }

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
}
