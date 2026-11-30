package com.anhtin.tmdt.backend.modules.visibility.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class VisibilityProfileDTO {
    private Long id;
    private String name;
    private String description;
    private String channel;
    private boolean active;

    private List<String> customerChannels = new ArrayList<>();
    private List<String> rankLevels = new ArrayList<>();
    private List<Long> customerGroupIds = new ArrayList<>();
    private List<Long> businessRegionIds = new ArrayList<>();
    private List<String> legacyProvinceCodes = new ArrayList<>();
    private List<String> currentProvinceCodes = new ArrayList<>();

    private List<Long> includedAgencyIds = new ArrayList<>();
    private List<Long> includedCustomerIds = new ArrayList<>();
    private List<ProductVisibilityRuleDTO.IdNameDTO> agencies = new ArrayList<>();
    private List<ProductVisibilityRuleDTO.IdNameDTO> customers = new ArrayList<>();

    private List<ProfileItemDTO> items = new ArrayList<>();
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static class ProfileItemDTO {
        private Long id;
        private String targetType; // PRODUCT | CATEGORY
        private Long targetId;
        private String targetCode;
        private String targetName;
        private String action; // SHOW | HIDE
        private LocalDateTime effectiveAt;
        private Long lastScheduleId;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getTargetType() { return targetType; }
        public void setTargetType(String targetType) { this.targetType = targetType; }
        public Long getTargetId() { return targetId; }
        public void setTargetId(Long targetId) { this.targetId = targetId; }
        public String getTargetCode() { return targetCode; }
        public void setTargetCode(String targetCode) { this.targetCode = targetCode; }
        public String getTargetName() { return targetName; }
        public void setTargetName(String targetName) { this.targetName = targetName; }
        public String getAction() { return action; }
        public void setAction(String action) { this.action = action; }
        public LocalDateTime getEffectiveAt() { return effectiveAt; }
        public void setEffectiveAt(LocalDateTime effectiveAt) { this.effectiveAt = effectiveAt; }
        public Long getLastScheduleId() { return lastScheduleId; }
        public void setLastScheduleId(Long lastScheduleId) { this.lastScheduleId = lastScheduleId; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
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
    public List<Long> getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(List<Long> includedAgencyIds) { this.includedAgencyIds = includedAgencyIds; }
    public List<Long> getIncludedCustomerIds() { return includedCustomerIds; }
    public void setIncludedCustomerIds(List<Long> includedCustomerIds) { this.includedCustomerIds = includedCustomerIds; }
    public List<ProductVisibilityRuleDTO.IdNameDTO> getAgencies() { return agencies; }
    public void setAgencies(List<ProductVisibilityRuleDTO.IdNameDTO> agencies) { this.agencies = agencies; }
    public List<ProductVisibilityRuleDTO.IdNameDTO> getCustomers() { return customers; }
    public void setCustomers(List<ProductVisibilityRuleDTO.IdNameDTO> customers) { this.customers = customers; }
    public List<ProfileItemDTO> getItems() { return items; }
    public void setItems(List<ProfileItemDTO> items) { this.items = items; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

