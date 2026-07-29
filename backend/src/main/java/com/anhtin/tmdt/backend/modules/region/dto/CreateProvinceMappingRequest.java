package com.anhtin.tmdt.backend.modules.region.dto;

public class CreateProvinceMappingRequest {
    private Long legacyProvinceCode;
    private Long currentProvinceCode;

    public Long getLegacyProvinceCode() { return legacyProvinceCode; }
    public void setLegacyProvinceCode(Long legacyProvinceCode) { this.legacyProvinceCode = legacyProvinceCode; }

    public Long getCurrentProvinceCode() { return currentProvinceCode; }
    public void setCurrentProvinceCode(Long currentProvinceCode) { this.currentProvinceCode = currentProvinceCode; }
}
