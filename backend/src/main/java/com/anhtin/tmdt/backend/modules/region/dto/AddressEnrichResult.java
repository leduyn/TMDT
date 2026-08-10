package com.anhtin.tmdt.backend.modules.region.dto;

import java.util.List;

public class AddressEnrichResult {
    private boolean success;
    private String streetAddress;
    private String wardName;
    private Long wardCode;
    private String districtName;
    private Long districtCode;
    private String provinceName;
    private Long provinceCode;
    private Double latitude;
    private Double longitude;
    private String message;
    private List<WardCandidate> wardCandidates;

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }
    public String getWardName() { return wardName; }
    public void setWardName(String wardName) { this.wardName = wardName; }
    public Long getWardCode() { return wardCode; }
    public void setWardCode(Long wardCode) { this.wardCode = wardCode; }
    public String getDistrictName() { return districtName; }
    public void setDistrictName(String districtName) { this.districtName = districtName; }
    public Long getDistrictCode() { return districtCode; }
    public void setDistrictCode(Long districtCode) { this.districtCode = districtCode; }
    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    public List<WardCandidate> getWardCandidates() { return wardCandidates; }
    public void setWardCandidates(List<WardCandidate> wardCandidates) { this.wardCandidates = wardCandidates; }
}
