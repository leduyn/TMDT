package com.anhtin.tmdt.backend.modules.region.dto;

public class AddressSearchResponse {
    private String type; // PROVINCE/DISTRICT/WARD
    private String name;
    private Long code;
    private String fullName;
    private String parentName;

    public AddressSearchResponse() {}

    public AddressSearchResponse(String type, String name, Long code, String fullName, String parentName) {
        this.type = type;
        this.name = name;
        this.code = code;
        this.fullName = fullName;
        this.parentName = parentName;
    }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Long getCode() { return code; }
    public void setCode(Long code) { this.code = code; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getParentName() { return parentName; }
    public void setParentName(String parentName) { this.parentName = parentName; }
}
