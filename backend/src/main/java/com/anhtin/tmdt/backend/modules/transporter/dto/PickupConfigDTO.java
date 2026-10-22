package com.anhtin.tmdt.backend.modules.transporter.dto;

public class PickupConfigDTO {
    private Long provinceCode;
    private Long wardCode;

    public PickupConfigDTO() {}

    public PickupConfigDTO(Long provinceCode, Long wardCode) {
        this.provinceCode = provinceCode;
        this.wardCode = wardCode;
    }

    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
    public Long getWardCode() { return wardCode; }
    public void setWardCode(Long wardCode) { this.wardCode = wardCode; }
}