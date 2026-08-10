package com.anhtin.tmdt.backend.modules.agency.dto;

import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import java.time.LocalDateTime;

public class AgencyStaffDTO {
    private Long id;
    private Long agencyId;
    private String agencyName;
    private String agencyCode;
    private String agencyStatus;
    private String fullName;
    private String phone;
    private boolean active;
    private boolean canCreateOrder;
    private boolean canViewPrices;
    private boolean canViewPromotions;
    private LocalDateTime createdAt;

    public AgencyStaffDTO() {}

    public AgencyStaffDTO(AgencyStaff staff) {
        this.id = staff.getId();
        this.fullName = staff.getFullName();
        this.phone = staff.getPhone();
        this.active = staff.isActive();
        this.canCreateOrder = staff.isCanCreateOrder();
        this.canViewPrices = staff.isCanViewPrices();
        this.canViewPromotions = staff.isCanViewPromotions();
        this.createdAt = staff.getCreatedAt();
        if (staff.getAgency() != null) {
            this.agencyId = staff.getAgency().getId();
            this.agencyName = staff.getAgency().getName();
            this.agencyCode = staff.getAgency().getCode();
            this.agencyStatus = staff.getAgency().getStatus() != null ? staff.getAgency().getStatus().name() : null;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
    public String getAgencyCode() { return agencyCode; }
    public void setAgencyCode(String agencyCode) { this.agencyCode = agencyCode; }
    public String getAgencyStatus() { return agencyStatus; }
    public void setAgencyStatus(String agencyStatus) { this.agencyStatus = agencyStatus; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public boolean isCanCreateOrder() { return canCreateOrder; }
    public void setCanCreateOrder(boolean canCreateOrder) { this.canCreateOrder = canCreateOrder; }
    public boolean isCanViewPrices() { return canViewPrices; }
    public void setCanViewPrices(boolean canViewPrices) { this.canViewPrices = canViewPrices; }
    public boolean isCanViewPromotions() { return canViewPromotions; }
    public void setCanViewPromotions(boolean canViewPromotions) { this.canViewPromotions = canViewPromotions; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
