package com.anhtin.tmdt.backend.modules.transporter.dto;

public class VehicleRequest {
    private Long transporterId;
    private String plateNumber;
    private String vehicleType;
    private Double capacity;
    private Boolean isActive;
    private Long routeId;
    private Long driverId;
    private String notes;

    public VehicleRequest() {}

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
    public Long getDriverId() { return driverId; }
    public void setDriverId(Long driverId) { this.driverId = driverId; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}