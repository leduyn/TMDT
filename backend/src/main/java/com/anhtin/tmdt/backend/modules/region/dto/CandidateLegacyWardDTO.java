package com.anhtin.tmdt.backend.modules.region.dto;

public class CandidateLegacyWardDTO {
    private Long code;
    private String name;
    private Long districtCode;
    private String districtName;
    private Long provinceCode;
    private String provinceName;

    public CandidateLegacyWardDTO() {}

    public CandidateLegacyWardDTO(Long code, String name, Long districtCode, String districtName, Long provinceCode, String provinceName) {
        this.code = code;
        this.name = name;
        this.districtCode = districtCode;
        this.districtName = districtName;
        this.provinceCode = provinceCode;
        this.provinceName = provinceName;
    }

    public Long getCode() { return code; }
    public void setCode(Long code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Long getDistrictCode() { return districtCode; }
    public void setDistrictCode(Long districtCode) { this.districtCode = districtCode; }

    public String getDistrictName() { return districtName; }
    public void setDistrictName(String districtName) { this.districtName = districtName; }

    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }

    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
}
