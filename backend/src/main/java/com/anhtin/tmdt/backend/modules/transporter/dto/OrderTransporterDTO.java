package com.anhtin.tmdt.backend.modules.transporter.dto;

import com.anhtin.tmdt.backend.modules.transporter.entity.OrderTransporter;
import com.anhtin.tmdt.backend.modules.transporter.entity.OrderTransporterStatus;

import java.time.LocalDateTime;

public class OrderTransporterDTO {
    private Long id;
    private Long orderId;
    private Long transporterId;
    private String transporterCode;
    private String transporterName;
    private String transporterPhone;
    private String contactName;
    private String contactPhone;
    private Long routeId;
    private String routeName;
    private Long originProvinceCode;
    private String originProvinceName;
    private Long originWardCode;
    private String originWardName;
    private Long destProvinceCode;
    private String destProvinceName;
    private Long destWardCode;
    private String destWardName;
    private String plateNumber;
    private String driverName;
    private String driverPhone;
    private Long tripId;
    private String tripScheduleDate;
    private Long selectedById;
    private LocalDateTime selectedAt;
    private OrderTransporterStatus status;
    private String notes;
    private LocalDateTime createdAt;

    public OrderTransporterDTO() {}

    public OrderTransporterDTO(OrderTransporter ot) {
        this.id = ot.getId();
        this.orderId = ot.getOrder() != null ? ot.getOrder().getId() : null;
        this.transporterId = ot.getTransporterId();
        this.transporterCode = ot.getTransporterCode();
        this.transporterName = ot.getTransporterName();
        this.transporterPhone = ot.getTransporterPhone();
        this.contactName = ot.getContactName();
        this.contactPhone = ot.getContactPhone();
        this.routeId = ot.getRouteId();
        this.routeName = ot.getRouteName();
        this.originProvinceCode = ot.getOriginProvinceCode();
        this.originProvinceName = ot.getOriginProvinceName();
        this.originWardCode = ot.getOriginWardCode();
        this.originWardName = ot.getOriginWardName();
        this.destProvinceCode = ot.getDestProvinceCode();
        this.destProvinceName = ot.getDestProvinceName();
        this.destWardCode = ot.getDestWardCode();
        this.destWardName = ot.getDestWardName();
        this.plateNumber = ot.getPlateNumber();
        this.driverName = ot.getDriverName();
        this.driverPhone = ot.getDriverPhone();
        this.tripId = ot.getTripId();
        this.tripScheduleDate = ot.getTripScheduleDate();
        this.selectedById = ot.getSelectedById();
        this.selectedAt = ot.getSelectedAt();
        this.status = ot.getStatus();
        this.notes = ot.getNotes();
        this.createdAt = ot.getCreatedAt();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public String getTransporterCode() { return transporterCode; }
    public void setTransporterCode(String transporterCode) { this.transporterCode = transporterCode; }
    public String getTransporterName() { return transporterName; }
    public void setTransporterName(String transporterName) { this.transporterName = transporterName; }
    public String getTransporterPhone() { return transporterPhone; }
    public void setTransporterPhone(String transporterPhone) { this.transporterPhone = transporterPhone; }
    public String getContactName() { return contactName; }
    public void setContactName(String contactName) { this.contactName = contactName; }
    public String getContactPhone() { return contactPhone; }
    public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
    public Long getRouteId() { return routeId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }
    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }
    public Long getOriginProvinceCode() { return originProvinceCode; }
    public void setOriginProvinceCode(Long originProvinceCode) { this.originProvinceCode = originProvinceCode; }
    public String getOriginProvinceName() { return originProvinceName; }
    public void setOriginProvinceName(String originProvinceName) { this.originProvinceName = originProvinceName; }
    public Long getOriginWardCode() { return originWardCode; }
    public void setOriginWardCode(Long originWardCode) { this.originWardCode = originWardCode; }
    public String getOriginWardName() { return originWardName; }
    public void setOriginWardName(String originWardName) { this.originWardName = originWardName; }
    public Long getDestProvinceCode() { return destProvinceCode; }
    public void setDestProvinceCode(Long destProvinceCode) { this.destProvinceCode = destProvinceCode; }
    public String getDestProvinceName() { return destProvinceName; }
    public void setDestProvinceName(String destProvinceName) { this.destProvinceName = destProvinceName; }
    public Long getDestWardCode() { return destWardCode; }
    public void setDestWardCode(Long destWardCode) { this.destWardCode = destWardCode; }
    public String getDestWardName() { return destWardName; }
    public void setDestWardName(String destWardName) { this.destWardName = destWardName; }
    public String getPlateNumber() { return plateNumber; }
    public void setPlateNumber(String plateNumber) { this.plateNumber = plateNumber; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public Long getTripId() { return tripId; }
    public void setTripId(Long tripId) { this.tripId = tripId; }
    public String getTripScheduleDate() { return tripScheduleDate; }
    public void setTripScheduleDate(String tripScheduleDate) { this.tripScheduleDate = tripScheduleDate; }
    public Long getSelectedById() { return selectedById; }
    public void setSelectedById(Long selectedById) { this.selectedById = selectedById; }
    public LocalDateTime getSelectedAt() { return selectedAt; }
    public void setSelectedAt(LocalDateTime selectedAt) { this.selectedAt = selectedAt; }
    public OrderTransporterStatus getStatus() { return status; }
    public void setStatus(OrderTransporterStatus status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}