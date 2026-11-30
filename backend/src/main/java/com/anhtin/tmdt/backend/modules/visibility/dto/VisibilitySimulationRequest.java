package com.anhtin.tmdt.backend.modules.visibility.dto;

public class VisibilitySimulationRequest {
    private Long productId;
    private Long agencyId;
    private Long customerId;
    private String channel = "WEB";

    // Optional manual overrides for what-if testing
    private String customerChannel; // WHOLESALE | RETAIL
    private String rankLevel;
    private Long businessRegionId;
    private String legacyProvinceCode;
    private String currentProvinceCode;

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public String getCustomerChannel() { return customerChannel; }
    public void setCustomerChannel(String customerChannel) { this.customerChannel = customerChannel; }
    public String getRankLevel() { return rankLevel; }
    public void setRankLevel(String rankLevel) { this.rankLevel = rankLevel; }
    public Long getBusinessRegionId() { return businessRegionId; }
    public void setBusinessRegionId(Long businessRegionId) { this.businessRegionId = businessRegionId; }
    public String getLegacyProvinceCode() { return legacyProvinceCode; }
    public void setLegacyProvinceCode(String legacyProvinceCode) { this.legacyProvinceCode = legacyProvinceCode; }
    public String getCurrentProvinceCode() { return currentProvinceCode; }
    public void setCurrentProvinceCode(String currentProvinceCode) { this.currentProvinceCode = currentProvinceCode; }
}

