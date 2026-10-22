package com.anhtin.tmdt.backend.modules.transporter.dto;

import java.time.LocalDateTime;

public class ScheduleDTO {
    private Long id;
    private Long routeId;
    private String routeName;
    private Integer daysOfWeek; // bitmask: T2=2, T3=4, T4=8, T5=16, T6=32, T7=64, CN=1
    private String pickupTime;
    private String dropoffTime;
    private String etaTime;
    private Boolean active;
    private LocalDateTime createdAt;

    public ScheduleDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getRouteId() { return routeId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }

    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }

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