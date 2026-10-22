package com.anhtin.tmdt.backend.modules.transporter.dto;

import com.anhtin.tmdt.backend.modules.transporter.entity.Vehicle;

public class VehicleDTO {
    private Long id;
    private Long transporterId;
    private String plateNumber;
    private String vehicleType;
    private Double capacity;
    private Boolean isActive;
    private Long routeId;
    private String routeName;
    private Long driverId;
    private String notes;

    public VehicleDTO() {}

    public VehicleDTO(Vehicle v) {
        this.id = v.getId();
        this.transporterId = v.getTransporter() != null ? v.getTransporter().getId() : null;
        this.plateNumber = v.getPlateNumber();
        this.vehicleType = v.getVehicleType();
        this.capacity = v.getCapacity();
        this.isActive = v.getIsActive();
        this.routeId = v.getRouteId();
        this.driverId = v.getDriverId();
        this.notes = v.getNotes();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public String getPlateNumber() { return plateNumber; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public Double getCapacity() { return capacity; }
    public void setCapacity(Double capacity) { this.capacity = capacity; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public Long getRouteId() { return routeId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }
    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }
    public Long getDriverId() { return driverId; }
    public void setDriverId(Long driverId) { this.driverId = driverId; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}