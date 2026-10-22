package com.anhtin.tmdt.backend.modules.transporter.entity;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "order_transporters")
public class OrderTransporter {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @Column(name = "transporter_id")
    private Long transporterId;

    @Column(name = "transporter_code")
    private String transporterCode;

    @Column(name = "transporter_name")
    private String transporterName;

    @Column(name = "transporter_phone")
    private String transporterPhone;

    @Column(name = "contact_name")
    private String contactName;

    @Column(name = "contact_phone")
    private String contactPhone;

    @Column(name = "trip_id")
    private Long tripId;

    @Column(name = "trip_schedule_date")
    private String tripScheduleDate;

    @Column(name = "route_id")
    private Long routeId;

    @Column(name = "route_name")
    private String routeName;

    @Column(name = "origin_province_code")
    private Long originProvinceCode;

    @Column(name = "origin_province_name")
    private String originProvinceName;

    @Column(name = "origin_ward_code")
    private Long originWardCode;

    @Column(name = "origin_ward_name")
    private String originWardName;

    @Column(name = "dest_province_code")
    private Long destProvinceCode;

    @Column(name = "dest_province_name")
    private String destProvinceName;

    @Column(name = "dest_ward_code")
    private Long destWardCode;

    @Column(name = "dest_ward_name")
    private String destWardName;

    @Column(name = "plate_number")
    private String plateNumber;

    @Column(name = "driver_name")
    private String driverName;

    @Column(name = "driver_phone")
    private String driverPhone;

    @Column(name = "selected_by_id")
    private Long selectedById;

    @Column(name = "selected_at")
    private LocalDateTime selectedAt = LocalDateTime.now();

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 30)
    private OrderTransporterStatus status = OrderTransporterStatus.PENDING_PICKUP;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public OrderTransporter() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }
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