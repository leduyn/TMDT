package com.anhtin.tmdt.backend.modules.visibility.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "product_visibility_rules")
public class ProductVisibilityRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VisibilityAction action = VisibilityAction.HIDE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VisibilityChannel channel = VisibilityChannel.ALL;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope_type", nullable = false, length = 20)
    private VisibilityScopeType scopeType = VisibilityScopeType.CATEGORY;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(name = "customer_channels", length = 50)
    private String customerChannels; // WHOLESALE,RETAIL

    @Column(name = "rank_levels", length = 500)
    private String rankLevels; // BRONZE,SILVER,GOLD,DIAMOND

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
    @CollectionTable(name = "product_visibility_rule_products", joinColumns = @JoinColumn(name = "rule_id"))
    @Column(name = "product_id")
    private Set<Long> productIds = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_visibility_rule_categories", joinColumns = @JoinColumn(name = "rule_id"))
    @Column(name = "category_id")
    private Set<Long> categoryIds = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_visibility_rule_agencies", joinColumns = @JoinColumn(name = "rule_id"))
    @Column(name = "agency_id")
    private Set<Long> includedAgencyIds = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_visibility_rule_customers", joinColumns = @JoinColumn(name = "rule_id"))
    @Column(name = "customer_id")
    private Set<Long> includedCustomerIds = new HashSet<>();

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

    public VisibilityAction getAction() { return action; }
    public void setAction(VisibilityAction action) { this.action = action; }

    public VisibilityChannel getChannel() { return channel; }
    public void setChannel(VisibilityChannel channel) { this.channel = channel; }

    public VisibilityScopeType getScopeType() { return scopeType; }
    public void setScopeType(VisibilityScopeType scopeType) { this.scopeType = scopeType; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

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

    public Set<Long> getProductIds() { return productIds; }
    public void setProductIds(Set<Long> productIds) { this.productIds = productIds != null ? productIds : new HashSet<>(); }

    public Set<Long> getCategoryIds() { return categoryIds; }
    public void setCategoryIds(Set<Long> categoryIds) { this.categoryIds = categoryIds != null ? categoryIds : new HashSet<>(); }

    public Set<Long> getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(Set<Long> includedAgencyIds) { this.includedAgencyIds = includedAgencyIds != null ? includedAgencyIds : new HashSet<>(); }

    public Set<Long> getIncludedCustomerIds() { return includedCustomerIds; }
    public void setIncludedCustomerIds(Set<Long> includedCustomerIds) { this.includedCustomerIds = includedCustomerIds != null ? includedCustomerIds : new HashSet<>(); }
}

