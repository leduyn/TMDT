package com.anhtin.tmdt.backend.modules.transporter.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "trips")
public class Trip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_id", nullable = false)
    private Schedule schedule;

    @Column(name = "date", nullable = false)
    private LocalDate date; // e.g., 2026-08-13

    public enum TripStatus { PENDING, IN_PROGRESS, COMPLETED, CANCELLED; }

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private TripStatus status = TripStatus.PENDING;

    @Column(name = "actual_pickup_time")
    private String actualPickupTime;

    @Column(name = "actual_dropoff_time")
    private String actualDropoffTime;

    @Column(name = "actual_eta_time")
    private String actualEtaTime;

    @Column(name = "vehicle_id")
    private Long vehicleId;

    @Column(name = "driver_name")
    private String driverName;

    @Column(name = "driver_phone")
    private String driverPhone;

    @Column(name = "order_count", nullable = false)
    private Integer orderCount = 0;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Default constructor
    public Trip() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Schedule getSchedule() { return schedule; }
    public void setSchedule(Schedule schedule) { this.schedule = schedule; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public TripStatus getStatus() { return status; }
    public void setStatus(TripStatus status) { this.status = status; }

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