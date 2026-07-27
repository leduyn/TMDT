package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "addresses")
public class Address {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_address", nullable = false, columnDefinition = "TEXT")
    private String fullAddress;

    @Column(name = "street_address")
    private String streetAddress;

    @Column(name = "ward_name")
    private String wardName;

    @Column(name = "ward_code")
    private Long wardCode;

    @Column(name = "district_name")
    private String districtName;

    @Column(name = "district_code")
    private Long districtCode;

    @Column(name = "province_name")
    private String provinceName;

    @Column(name = "province_code")
    private Long provinceCode;

    @Column(name = "legacy_full_address", columnDefinition = "TEXT")
    private String legacyFullAddress;

    @Column(name = "legacy_ward_name")
    private String legacyWardName;

    @Column(name = "legacy_ward_code")
    private Long legacyWardCode;

    @Column(name = "legacy_district_name")
    private String legacyDistrictName;

    @Column(name = "legacy_district_code")
    private Long legacyDistrictCode;

    @Column(name = "legacy_province_name")
    private String legacyProvinceName;

    @Column(name = "legacy_province_code")
    private Long legacyProvinceCode;

    @Column(name = "latitude")
    private Double latitude;

    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "search_text", columnDefinition = "TEXT")
    private String searchText;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Address() {}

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

    public String getSearchText() { return searchText; }
    public void setSearchText(String searchText) { this.searchText = searchText; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
