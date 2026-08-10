package com.anhtin.tmdt.backend.modules.region.dto;

public class OsmAddressDTO {
    private String osmId;
    private String type;
    private long id;
    private double lat;
    private double lon;
    private String housenumber;
    private String street;
    private String ward;
    private String district;
    private String city;

    public OsmAddressDTO() {}

    public String getOsmId() { return osmId; }
    public void setOsmId(String osmId) { this.osmId = osmId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }

    public double getLon() { return lon; }
    public void setLon(double lon) { this.lon = lon; }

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
