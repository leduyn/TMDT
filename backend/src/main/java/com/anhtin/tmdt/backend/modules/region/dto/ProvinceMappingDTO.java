package com.anhtin.tmdt.backend.modules.region.dto;

import java.time.LocalDateTime;

public class ProvinceMappingDTO {
    private Long id;
    private Long legacyProvinceCode;
    private String legacyProvinceName;
    private String legacyDivisionType;
    private Long currentProvinceCode;
    private String currentProvinceName;
    private String currentDivisionType;
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getLegacyProvinceCode() { return legacyProvinceCode; }
    public void setLegacyProvinceCode(Long legacyProvinceCode) { this.legacyProvinceCode = legacyProvinceCode; }

    public String getLegacyProvinceName() { return legacyProvinceName; }
    public void setLegacyProvinceName(String legacyProvinceName) { this.legacyProvinceName = legacyProvinceName; }

    public String getLegacyDivisionType() { return legacyDivisionType; }
    public void setLegacyDivisionType(String legacyDivisionType) { this.legacyDivisionType = legacyDivisionType; }

    public Long getCurrentProvinceCode() { return currentProvinceCode; }
    public void setCurrentProvinceCode(Long currentProvinceCode) { this.currentProvinceCode = currentProvinceCode; }

    public String getCurrentProvinceName() { return currentProvinceName; }
    public void setCurrentProvinceName(String currentProvinceName) { this.currentProvinceName = currentProvinceName; }

    public String getCurrentDivisionType() { return currentDivisionType; }
    public void setCurrentDivisionType(String currentDivisionType) { this.currentDivisionType = currentDivisionType; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
