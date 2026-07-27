package com.anhtin.tmdt.backend.modules.region.dto;

public class MapWardRequest {
    private Long legacyWardCode;
    private Long currentWardCode;

    public Long getLegacyWardCode() { return legacyWardCode; }
    public void setLegacyWardCode(Long legacyWardCode) { this.legacyWardCode = legacyWardCode; }

    public Long getCurrentWardCode() { return currentWardCode; }
    public void setCurrentWardCode(Long currentWardCode) { this.currentWardCode = currentWardCode; }
}
