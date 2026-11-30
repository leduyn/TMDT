package com.anhtin.tmdt.backend.modules.visibility.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "product_visibility_profiles")
public class ProductVisibilityProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VisibilityChannel channel = VisibilityChannel.ALL;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "customer_channels", length = 50)
    private String customerChannels;

    @Column(name = "rank_levels", length = 500)
    private String rankLevels;

    @Column(name = "customer_group_ids", length = 500)
    private String customerGroupIds;

    @Column(name = "business_region_ids", length = 500)
    private String businessRegionIds;

    @Column(name = "legacy_province_codes", length = 1000)
    private String legacyProvinceCodes;

    @Column(name = "current_province_codes", length = 1000)
    private String currentProvinceCodes;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_visibility_profile_agencies", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "agency_id")
    private Set<Long> includedAgencyIds = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_visibility_profile_customers", joinColumns = @JoinColumn(name = "profile_id"))
    @Column(name = "customer_id")
    private Set<Long> includedCustomerIds = new HashSet<>();

    @OneToMany(mappedBy = "profile", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<ProductVisibilityProfileItem> items = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public VisibilityChannel getChannel() { return channel; }
    public void setChannel(VisibilityChannel channel) { this.channel = channel; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getCustomerChannels() { return customerChannels; }
    public void setCustomerChannels(String customerChannels) { this.customerChannels = customerChannels; }
    public String getRankLevels() { return rankLevels; }
    public void setRankLevels(String rankLevels) { this.rankLevels = rankLevels; }
    public String getCustomerGroupIds() { return customerGroupIds; }
    public void setCustomerGroupIds(String customerGroupIds) { this.customerGroupIds = customerGroupIds; }
    public String getBusinessRegionIds() { return businessRegionIds; }
    public void setBusinessRegionIds(String businessRegionIds) { this.businessRegionIds = businessRegionIds; }
    public String getLegacyProvinceCodes() { return legacyProvinceCodes; }
    public void setLegacyProvinceCodes(String legacyProvinceCodes) { this.legacyProvinceCodes = legacyProvinceCodes; }
    public String getCurrentProvinceCodes() { return currentProvinceCodes; }
    public void setCurrentProvinceCodes(String currentProvinceCodes) { this.currentProvinceCodes = currentProvinceCodes; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public Set<Long> getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(Set<Long> includedAgencyIds) { this.includedAgencyIds = includedAgencyIds != null ? includedAgencyIds : new HashSet<>(); }
    public Set<Long> getIncludedCustomerIds() { return includedCustomerIds; }
    public void setIncludedCustomerIds(Set<Long> includedCustomerIds) { this.includedCustomerIds = includedCustomerIds != null ? includedCustomerIds : new HashSet<>(); }
    public List<ProductVisibilityProfileItem> getItems() { return items; }
    public void setItems(List<ProductVisibilityProfileItem> items) { this.items = items != null ? items : new ArrayList<>(); }
}

