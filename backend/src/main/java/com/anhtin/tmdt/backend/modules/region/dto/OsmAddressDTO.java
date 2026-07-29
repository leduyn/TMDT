package com.anhtin.tmdt.backend.modules.region.dto;

public class OsmAddressDTO {
    private String osmId;       // "node/12345"
    private String type;        // "node", "way", "relation"
    private Long id;
    private Double lat;
    private Double lon;
    private String housenumber;
    private String street;
    private String ward;
    private String district;
    private String city;

    public String getOsmId() { return osmId; }
    public void setOsmId(String osmId) { this.osmId = osmId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }

    public Double getLon() { return lon; }
    public void setLon(Double lon) { this.lon = lon; }

    public String getHousenumber() { return housenumber; }
    public void setHousenumber(String housenumber) { this.housenumber = housenumber; }

    public String getStreet() { return street; }
    public void setStreet(String street) { this.street = street; }

    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }

    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
}
