package com.anhtin.tmdt.backend.modules.agency.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateAgencyStaffRequest {
    private Long agencyId;

    @NotBlank
    private String fullName;

    @NotBlank
    private String phone;

    @NotBlank
    @Size(min = 6)
    private String password;

    private boolean canCreateOrder;
    private boolean canViewPrices;
    private boolean canViewPromotions;

    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public boolean isCanCreateOrder() { return canCreateOrder; }
    public void setCanCreateOrder(boolean canCreateOrder) { this.canCreateOrder = canCreateOrder; }
    public boolean isCanViewPrices() { return canViewPrices; }
    public void setCanViewPrices(boolean canViewPrices) { this.canViewPrices = canViewPrices; }
    public boolean isCanViewPromotions() { return canViewPromotions; }
    public void setCanViewPromotions(boolean canViewPromotions) { this.canViewPromotions = canViewPromotions; }
}
