package com.anhtin.tmdt.backend.modules.agency.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdateAgencyStaffRequest {
    @NotBlank
    private String fullName;

    @NotBlank
    private String phone;

    private String password;

    private Boolean active;
    private Boolean canCreateOrder;
    private Boolean canViewPrices;
    private Boolean canViewPromotions;

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public Boolean getCanCreateOrder() { return canCreateOrder; }
    public void setCanCreateOrder(Boolean canCreateOrder) { this.canCreateOrder = canCreateOrder; }
    public Boolean getCanViewPrices() { return canViewPrices; }
    public void setCanViewPrices(Boolean canViewPrices) { this.canViewPrices = canViewPrices; }
    public Boolean getCanViewPromotions() { return canViewPromotions; }
    public void setCanViewPromotions(Boolean canViewPromotions) { this.canViewPromotions = canViewPromotions; }
}
