package com.anhtin.tmdt.backend.modules.agency.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "agency_staff")
@NoArgsConstructor
@AllArgsConstructor
public class AgencyStaff {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(unique = true, nullable = false)
    private String phone;

    @Column(nullable = false)
    private String password;

    @Column(name = "can_create_order")
    private boolean canCreateOrder = false;

    @Column(name = "can_view_prices")
    private boolean canViewPrices = false;

    @Column(name = "can_view_promotions")
    private boolean canViewPromotions = false;

    private boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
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
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
