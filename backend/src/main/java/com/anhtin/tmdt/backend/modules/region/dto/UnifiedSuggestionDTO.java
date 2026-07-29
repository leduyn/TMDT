package com.anhtin.tmdt.backend.modules.region.dto;

public class UnifiedSuggestionDTO {
    private Long id;
    private String fullAddress;
    private String streetAddress;
    private String wardName;
    private Long wardCode;
    private String districtName;
    private Long districtCode;
    private String provinceName;
    private Long provinceCode;
    private Double latitude;
    private Double longitude;
    private String name;
    private String source; // "address" | "geojson"
    private String housenumber;
    private String street;
    private String subdistrict;
    private String district;
    private String structuredAddress;

    public UnifiedSuggestionDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullAddress() { return fullAddress; }
    public void setFullAddress(String fullAddress) { this.fullAddress = fullAddress; }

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

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }

    public String getHousenumber() { return housenumber; }
    public void setHousenumber(String housenumber) { this.housenumber = housenumber; }

    public String getStreet() { return street; }
    public void setStreet(String street) { this.street = street; }

    public String getSubdistrict() { return subdistrict; }
    public void setSubdistrict(String subdistrict) { this.subdistrict = subdistrict; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getStructuredAddress() { return structuredAddress; }
    public void setStructuredAddress(String structuredAddress) { this.structuredAddress = structuredAddress; }
}
