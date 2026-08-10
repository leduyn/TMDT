package com.anhtin.tmdt.backend.modules.region.dto;

public class WardCandidate {
    private Long code;
    private String name;
    private String districtName;
    private Long districtCode;
    private String provinceName;
    private Long provinceCode;
    private double score;

    public WardCandidate() {}

    public WardCandidate(Long code, String name, String districtName, Long districtCode,
                         String provinceName, Long provinceCode, double score) {
        this.code = code;
        this.name = name;
        this.districtName = districtName;
        this.districtCode = districtCode;
        this.provinceName = provinceName;
        this.provinceCode = provinceCode;
        this.score = score;
    }

    public Long getCode() { return code; }
    public void setCode(Long code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDistrictName() { return districtName; }
    public void setDistrictName(String districtName) { this.districtName = districtName; }
    public Long getDistrictCode() { return districtCode; }
    public void setDistrictCode(Long districtCode) { this.districtCode = districtCode; }
    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
    public double getScore() { return score; }
    public void setScore(double score) { this.score = score; }
}
