package com.anhtin.tmdt.backend.modules.visibility.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class ProductVisibilityRuleDTO {
    private Long id;
    private String name;
    private String description;
    private String action; // SHOW | HIDE
    private String channel; // ALL | WEB | APP
    private String scopeType; // ALL | CATEGORY | PRODUCT
    private boolean active;
    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private List<String> customerChannels = new ArrayList<>();
    private List<String> rankLevels = new ArrayList<>();
    private List<Long> customerGroupIds = new ArrayList<>();
    private List<Long> businessRegionIds = new ArrayList<>();
    private List<String> legacyProvinceCodes = new ArrayList<>();
    private List<String> currentProvinceCodes = new ArrayList<>();

    private List<Long> productIds = new ArrayList<>();
    private List<Long> categoryIds = new ArrayList<>();
    private List<Long> includedAgencyIds = new ArrayList<>();
    private List<Long> includedCustomerIds = new ArrayList<>();

    private List<IdNameDTO> products = new ArrayList<>();
    private List<IdNameDTO> categories = new ArrayList<>();
    private List<IdNameDTO> agencies = new ArrayList<>();
    private List<IdNameDTO> customers = new ArrayList<>();

    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static class IdNameDTO {
        private Long id;
        private String code;
        private String name;

        public IdNameDTO() {}
        public IdNameDTO(Long id, String code, String name) {
            this.id = id;
            this.code = code;
            this.name = name;
        }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public String getScopeType() { return scopeType; }
    public void setScopeType(String scopeType) { this.scopeType = scopeType; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
    public List<String> getCustomerChannels() { return customerChannels; }
    public void setCustomerChannels(List<String> customerChannels) { this.customerChannels = customerChannels; }
    public List<String> getRankLevels() { return rankLevels; }
    public void setRankLevels(List<String> rankLevels) { this.rankLevels = rankLevels; }
    public List<Long> getCustomerGroupIds() { return customerGroupIds; }
    public void setCustomerGroupIds(List<Long> customerGroupIds) { this.customerGroupIds = customerGroupIds; }
    public List<Long> getBusinessRegionIds() { return businessRegionIds; }
    public void setBusinessRegionIds(List<Long> businessRegionIds) { this.businessRegionIds = businessRegionIds; }
    public List<String> getLegacyProvinceCodes() { return legacyProvinceCodes; }
    public void setLegacyProvinceCodes(List<String> legacyProvinceCodes) { this.legacyProvinceCodes = legacyProvinceCodes; }
    public List<String> getCurrentProvinceCodes() { return currentProvinceCodes; }
    public void setCurrentProvinceCodes(List<String> currentProvinceCodes) { this.currentProvinceCodes = currentProvinceCodes; }
    public List<Long> getProductIds() { return productIds; }
    public void setProductIds(List<Long> productIds) { this.productIds = productIds; }
    public List<Long> getCategoryIds() { return categoryIds; }
    public void setCategoryIds(List<Long> categoryIds) { this.categoryIds = categoryIds; }
    public List<Long> getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(List<Long> includedAgencyIds) { this.includedAgencyIds = includedAgencyIds; }
    public List<Long> getIncludedCustomerIds() { return includedCustomerIds; }
    public void setIncludedCustomerIds(List<Long> includedCustomerIds) { this.includedCustomerIds = includedCustomerIds; }
    public List<IdNameDTO> getProducts() { return products; }
    public void setProducts(List<IdNameDTO> products) { this.products = products; }
    public List<IdNameDTO> getCategories() { return categories; }
    public void setCategories(List<IdNameDTO> categories) { this.categories = categories; }
    public List<IdNameDTO> getAgencies() { return agencies; }
    public void setAgencies(List<IdNameDTO> agencies) { this.agencies = agencies; }
    public List<IdNameDTO> getCustomers() { return customers; }
    public void setCustomers(List<IdNameDTO> customers) { this.customers = customers; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

