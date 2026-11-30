package com.anhtin.tmdt.backend.modules.visibility.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;
import java.util.List;

public class ProductVisibilityRuleRequest {
    @NotBlank(message = "Tên quy tắc không được để trống")
    private String name;
    private String description;
    private String action = "HIDE"; // SHOW | HIDE
    private String channel = "ALL"; // ALL | WEB | APP
    private String scopeType = "CATEGORY"; // ALL | CATEGORY | PRODUCT
    private Boolean active = true;
    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private List<String> customerChannels;
    private List<String> rankLevels;
    private List<Long> customerGroupIds;
    private List<Long> businessRegionIds;
    private List<String> legacyProvinceCodes;
    private List<String> currentProvinceCodes;

    private List<Long> productIds;
    private List<Long> categoryIds;
    private List<Long> includedAgencyIds;
    private List<Long> includedCustomerIds;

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
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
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
}

