package com.anhtin.tmdt.backend.modules.transporter.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "schedules")
public class Schedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "route_id", nullable = false)
    private Route route;

    @Column(name = "days_of_week", nullable = false)
    private Integer daysOfWeek; // bitmask: T2=2, T3=4, T4=8, T5=16, T6=32, T7=64, CN=1

    @Column(name = "pickup_time", nullable = false)
    private String pickupTime; // e.g., "08:00"

    @Column(name = "dropoff_time", nullable = false)
    private String dropoffTime; // e.g., "12:00"

    @Column(name = "eta_time", nullable = false)
    private String etaTime; // e.g., "00:00"

    @Column(name = "active", nullable = false)
    private Boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Default constructor
    public Schedule() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Route getRoute() { return route; }
    public void setRoute(Route route) { this.route = route; }

    public Integer getDaysOfWeek() { return daysOfWeek; }
    public void setDaysOfWeek(Integer daysOfWeek) { this.daysOfWeek = daysOfWeek; }

    public String getPickupTime() { return pickupTime; }
    public void setPickupTime(String pickupTime) { this.pickupTime = pickupTime; }

    public String getDropoffTime() { return dropoffTime; }
    public void setDropoffTime(String dropoffTime) { this.dropoffTime = dropoffTime; }

    public String getEtaTime() { return etaTime; }
    public void setEtaTime(String etaTime) { this.etaTime = etaTime; }

    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}