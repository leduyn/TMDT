package com.anhtin.tmdt.backend.modules.transporter.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class TripDTO {
    private Long id;
    private Long scheduleId;
    private LocalDate date;
    private String status; // PENDING, IN_PROGRESS, COMPLETED, CANCELLED
    private String actualPickupTime;
    private String actualDropoffTime;
    private String actualEtaTime;
    private Long vehicleId;
    private String driverName;
    private String driverPhone;
    private Integer orderCount;
    private LocalDateTime createdAt;

    public TripDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getScheduleId() { return scheduleId; }
    public void setScheduleId(Long scheduleId) { this.scheduleId = scheduleId; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getActualPickupTime() { return actualPickupTime; }
    public void setActualPickupTime(String actualPickupTime) { this.actualPickupTime = actualPickupTime; }

    public String getActualDropoffTime() { return actualDropoffTime; }
    public void setActualDropoffTime(String actualDropoffTime) { this.actualDropoffTime = actualDropoffTime; }

    public String getActualEtaTime() { return actualEtaTime; }
    public void setActualEtaTime(String actualEtaTime) { this.actualEtaTime = actualEtaTime; }

    public Long getVehicleId() { return vehicleId; }
    public void setVehicleId(Long vehicleId) { this.vehicleId = vehicleId; }

    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }

    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }

    public Integer getOrderCount() { return orderCount; }
    public void setOrderCount(Integer orderCount) { this.orderCount = orderCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}