package com.anhtin.tmdt.backend.modules.transporter.dto;

import com.anhtin.tmdt.backend.modules.transporter.entity.Driver;

public class DriverDTO {
    private Long id;
    private Long transporterId;
    private String name;
    private String phone;
    private String licenseNumber;
    private Boolean isActive;
    private Long routeId;
    private String routeName;

    public DriverDTO() {}

    public DriverDTO(Driver d) {
        this.id = d.getId();
        this.transporterId = d.getTransporter() != null ? d.getTransporter().getId() : null;
        this.name = d.getName();
        this.phone = d.getPhone();
        this.licenseNumber = d.getLicenseNumber();
        this.isActive = d.getIsActive();
        this.routeId = d.getRouteId();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getLicenseNumber() { return licenseNumber; }
    public void setLicenseNumber(String licenseNumber) { this.licenseNumber = licenseNumber; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public Long getRouteId() { return routeId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }
    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }
}