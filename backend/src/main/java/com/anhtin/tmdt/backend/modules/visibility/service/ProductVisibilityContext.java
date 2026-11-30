package com.anhtin.tmdt.backend.modules.visibility.service;

public class ProductVisibilityContext {
    private boolean bypassVisibility;
    private Long agencyId;
    private Long customerId;
    private Long userId;
    private Long customerGroupId;
    private String customerChannel = "RETAIL"; // WHOLESALE | RETAIL
    private String rankLevel;
    private Long businessRegionId;
    private String businessRegionCode;
    private String legacyProvinceCode;
    private String legacyProvinceName;
    private String currentProvinceCode;
    private String currentProvinceName;
    private String channel = "WEB"; // WEB | APP

    public boolean isBypassVisibility() { return bypassVisibility; }
    public void setBypassVisibility(boolean bypassVisibility) { this.bypassVisibility = bypassVisibility; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getCustomerGroupId() { return customerGroupId; }
    public void setCustomerGroupId(Long customerGroupId) { this.customerGroupId = customerGroupId; }
    public String getCustomerChannel() { return customerChannel; }
    public void setCustomerChannel(String customerChannel) { this.customerChannel = customerChannel; }
    public String getRankLevel() { return rankLevel; }
    public void setRankLevel(String rankLevel) { this.rankLevel = rankLevel; }
    public Long getBusinessRegionId() { return businessRegionId; }
    public void setBusinessRegionId(Long businessRegionId) { this.businessRegionId = businessRegionId; }
    public String getBusinessRegionCode() { return businessRegionCode; }
    public void setBusinessRegionCode(String businessRegionCode) { this.businessRegionCode = businessRegionCode; }
    public String getLegacyProvinceCode() { return legacyProvinceCode; }
    public void setLegacyProvinceCode(String legacyProvinceCode) { this.legacyProvinceCode = legacyProvinceCode; }
    public String getLegacyProvinceName() { return legacyProvinceName; }
    public void setLegacyProvinceName(String legacyProvinceName) { this.legacyProvinceName = legacyProvinceName; }
    public String getCurrentProvinceCode() { return currentProvinceCode; }
    public void setCurrentProvinceCode(String currentProvinceCode) { this.currentProvinceCode = currentProvinceCode; }
    public String getCurrentProvinceName() { return currentProvinceName; }
    public void setCurrentProvinceName(String currentProvinceName) { this.currentProvinceName = currentProvinceName; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
}

