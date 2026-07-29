package com.anhtin.tmdt.backend.modules.region.dto;

public class GeoJsonSuggestionDTO {
    private String fullAddress;
    private String streetAddress;
    private String city;
    private String name;
    private Double latitude;
    private Double longitude;
    private String housenumber;
    private String street;
    private String subdistrict;
    private String district;
    private String structuredAddress;

    public GeoJsonSuggestionDTO() {}

    public GeoJsonSuggestionDTO(String fullAddress, String streetAddress, String city, String name,
                                Double latitude, Double longitude,
                                String housenumber, String street, String subdistrict, String district,
                                String structuredAddress) {
        this.fullAddress = fullAddress;
        this.streetAddress = streetAddress;
        this.city = city;
        this.name = name;
        this.latitude = latitude;
        this.longitude = longitude;
        this.housenumber = housenumber;
        this.street = street;
        this.subdistrict = subdistrict;
        this.district = district;
        this.structuredAddress = structuredAddress;
    }

    public String getFullAddress() { return fullAddress; }
    public void setFullAddress(String fullAddress) { this.fullAddress = fullAddress; }

    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }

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
