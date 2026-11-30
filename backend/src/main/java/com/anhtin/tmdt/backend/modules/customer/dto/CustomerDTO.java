package com.anhtin.tmdt.backend.modules.customer.dto;

import com.anhtin.tmdt.backend.modules.customer.entity.Customer;

public class CustomerDTO {
    private Long id;
    private Long agencyId;
    private Long userId;
    private String organizationName;
    private String taxCode;
    private String email;
    private String shippingAddress;
    private String billingAddress;
    private String receiverName;
    private String receiverPhone;
    private String note;
    private String status;
    private boolean assigned;
    private String createdAt;
    private String updatedAt;

    public CustomerDTO() {}

    public CustomerDTO(Customer customer) {
        this.id = customer.getId();
        this.agencyId = customer.getAgencyId();
        this.userId = customer.getUserId();
        this.organizationName = customer.getOrganizationName();
        this.taxCode = customer.getTaxCode();
        this.email = customer.getEmail();
        this.shippingAddress = customer.getShippingAddress();
        this.billingAddress = customer.getBillingAddress();
        this.receiverName = customer.getReceiverName();
        this.receiverPhone = customer.getReceiverPhone();
        this.note = customer.getNote();
        this.status = customer.getStatus() != null ? customer.getStatus().name() : "ACTIVE";
        this.assigned = false;
        this.createdAt = customer.getCreatedAt() != null ? customer.getCreatedAt().toString() : null;
        this.updatedAt = customer.getUpdatedAt() != null ? customer.getUpdatedAt().toString() : null;
    }

    public CustomerDTO(Customer customer, boolean assigned) {
        this(customer);
        this.assigned = assigned;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getOrganizationName() { return organizationName; }
    public void setOrganizationName(String organizationName) { this.organizationName = organizationName; }
    public String getTaxCode() { return taxCode; }
    public void setTaxCode(String taxCode) { this.taxCode = taxCode; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getShippingAddress() { return shippingAddress; }
    public void setShippingAddress(String shippingAddress) { this.shippingAddress = shippingAddress; }
    public String getBillingAddress() { return billingAddress; }
    public void setBillingAddress(String billingAddress) { this.billingAddress = billingAddress; }
    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }
    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String receiverPhone) { this.receiverPhone = receiverPhone; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public boolean isAssigned() { return assigned; }
    public void setAssigned(boolean assigned) { this.assigned = assigned; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
