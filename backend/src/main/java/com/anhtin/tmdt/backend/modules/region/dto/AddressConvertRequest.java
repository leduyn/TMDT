package com.anhtin.tmdt.backend.modules.region.dto;

public class AddressConvertRequest {
    private String address;
    private String direction; // CURRENT_TO_LEGACY / LEGACY_TO_CURRENT

    public AddressConvertRequest() {}

    public AddressConvertRequest(String address, String direction) {
        this.address = address;
        this.direction = direction;
    }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getDirection() { return direction; }
    public void setDirection(String direction) { this.direction = direction; }
}
