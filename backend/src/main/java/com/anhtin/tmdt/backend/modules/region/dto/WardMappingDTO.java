package com.anhtin.tmdt.backend.modules.region.dto;

import java.time.LocalDateTime;

public class WardMappingDTO {
    private Long id;
    private Long legacyWardCode;
    private String legacyWardName;
    private String legacyDivisionType;
    private Long currentWardCode;
    private String currentWardName;
    private String currentDivisionType;
    private String currentProvinceName;
    private Long currentProvinceCode;
    private LocalDateTime createdAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getLegacyWardCode() { return legacyWardCode; }
    public void setLegacyWardCode(Long legacyWardCode) { this.legacyWardCode = legacyWardCode; }

    public String getLegacyWardName() { return legacyWardName; }
    public void setLegacyWardName(String legacyWardName) { this.legacyWardName = legacyWardName; }

    public String getLegacyDivisionType() { return legacyDivisionType; }
    public void setLegacyDivisionType(String legacyDivisionType) { this.legacyDivisionType = legacyDivisionType; }

    public Long getCurrentWardCode() { return currentWardCode; }
    public void setCurrentWardCode(Long currentWardCode) { this.currentWardCode = currentWardCode; }

    public String getCurrentWardName() { return currentWardName; }
    public void setCurrentWardName(String currentWardName) { this.currentWardName = currentWardName; }

    public String getCurrentDivisionType() { return currentDivisionType; }
    public void setCurrentDivisionType(String currentDivisionType) { this.currentDivisionType = currentDivisionType; }

    public String getCurrentProvinceName() { return currentProvinceName; }
    public void setCurrentProvinceName(String currentProvinceName) { this.currentProvinceName = currentProvinceName; }

    public Long getCurrentProvinceCode() { return currentProvinceCode; }
    public void setCurrentProvinceCode(Long currentProvinceCode) { this.currentProvinceCode = currentProvinceCode; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
