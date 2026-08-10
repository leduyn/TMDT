package com.anhtin.tmdt.backend.modules.region.dto;

public class AddressEnrichRequest {
    private String addressText;
    private Double latitude;
    private Double longitude;
    private Long hintProvinceCode;
    private Long hintDistrictCode;

    public String getAddressText() { return addressText; }
    public void setAddressText(String addressText) { this.addressText = addressText; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public Long getHintProvinceCode() { return hintProvinceCode; }
    public void setHintProvinceCode(Long hintProvinceCode) { this.hintProvinceCode = hintProvinceCode; }
    public Long getHintDistrictCode() { return hintDistrictCode; }
    public void setHintDistrictCode(Long hintDistrictCode) { this.hintDistrictCode = hintDistrictCode; }
}
