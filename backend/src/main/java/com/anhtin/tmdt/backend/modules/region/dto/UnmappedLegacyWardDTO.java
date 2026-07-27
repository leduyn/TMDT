package com.anhtin.tmdt.backend.modules.region.dto;

public class UnmappedLegacyWardDTO {
    private Long id;
    private Long code;
    private String name;
    private String districtName;
    private String provinceName;
    private Long provinceCode;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCode() { return code; }
    public void setCode(Long code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDistrictName() { return districtName; }
    public void setDistrictName(String districtName) { this.districtName = districtName; }
    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
}
