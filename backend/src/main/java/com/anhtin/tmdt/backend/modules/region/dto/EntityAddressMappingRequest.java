package com.anhtin.tmdt.backend.modules.region.dto;

public class EntityAddressMappingRequest {
    private String entityType; // "CUSTOMER" or "AGENCY"
    private Long entityId;
    private Long addressId;

    private String fullAddress;
    private String streetAddress;
    private String wardName;
    private Long wardCode;
    private String districtName;
    private Long districtCode;
    private String provinceName;
    private Long provinceCode;

    private String legacyFullAddress;
    private String legacyWardName;
    private Long legacyWardCode;
    private String legacyDistrictName;
    private Long legacyDistrictCode;
    private String legacyProvinceName;
    private Long legacyProvinceCode;

    private Double latitude;
    private Double longitude;

    private String addressType = "SHIPPING";
    private String receiverName;
    private String receiverPhone;
    private Boolean isDefault = false;

    public EntityAddressMappingRequest() {}

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public Long getEntityId() { return entityId; }
    public void setEntityId(Long entityId) { this.entityId = entityId; }

    public Long getAddressId() { return addressId; }
    public void setAddressId(Long addressId) { this.addressId = addressId; }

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

    public String getLegacyFullAddress() { return legacyFullAddress; }
    public void setLegacyFullAddress(String legacyFullAddress) { this.legacyFullAddress = legacyFullAddress; }

    public String getLegacyWardName() { return legacyWardName; }
    public void setLegacyWardName(String legacyWardName) { this.legacyWardName = legacyWardName; }

    public Long getLegacyWardCode() { return legacyWardCode; }
    public void setLegacyWardCode(Long legacyWardCode) { this.legacyWardCode = legacyWardCode; }

    public String getLegacyDistrictName() { return legacyDistrictName; }
    public void setLegacyDistrictName(String legacyDistrictName) { this.legacyDistrictName = legacyDistrictName; }

    public Long getLegacyDistrictCode() { return legacyDistrictCode; }
    public void setLegacyDistrictCode(Long legacyDistrictCode) { this.legacyDistrictCode = legacyDistrictCode; }

    public String getLegacyProvinceName() { return legacyProvinceName; }
    public void setLegacyProvinceName(String legacyProvinceName) { this.legacyProvinceName = legacyProvinceName; }

    public Long getLegacyProvinceCode() { return legacyProvinceCode; }
    public void setLegacyProvinceCode(Long legacyProvinceCode) { this.legacyProvinceCode = legacyProvinceCode; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

    public String getAddressType() { return addressType; }
    public void setAddressType(String addressType) { this.addressType = addressType; }

    public String getReceiverName() { return receiverName; }
    public void setReceiverName(String receiverName) { this.receiverName = receiverName; }

    public String getReceiverPhone() { return receiverPhone; }
    public void setReceiverPhone(String receiverPhone) { this.receiverPhone = receiverPhone; }

    public Boolean getIsDefault() { return isDefault; }
    public void setIsDefault(Boolean isDefault) { this.isDefault = isDefault; }
}
