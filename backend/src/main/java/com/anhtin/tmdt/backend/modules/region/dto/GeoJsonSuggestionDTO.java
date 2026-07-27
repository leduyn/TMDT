package com.anhtin.tmdt.backend.modules.region.dto;

public class GeoJsonSuggestionDTO {
    private String fullAddress;
    private String streetAddress;
    private String city;
    private String name;
    private Double latitude;
    private Double longitude;

    public GeoJsonSuggestionDTO() {}

    public GeoJsonSuggestionDTO(String fullAddress, String streetAddress, String city, String name, Double latitude, Double longitude) {
        this.fullAddress = fullAddress;
        this.streetAddress = streetAddress;
        this.city = city;
        this.name = name;
        this.latitude = latitude;
        this.longitude = longitude;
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
}
