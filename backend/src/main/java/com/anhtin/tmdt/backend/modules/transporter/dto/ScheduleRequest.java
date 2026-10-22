package com.anhtin.tmdt.backend.modules.transporter.dto;


public class ScheduleRequest {
    private Integer daysOfWeek; // bitmask: CN=1, T2=2, T3=4, T4=8, T5=16, T6=32, T7=64
    private String pickupTime;  // e.g., "08:00"
    private String dropoffTime; // e.g., "12:00"
    private String etaTime;     // e.g., "00:00"
    private Boolean active;

    public ScheduleRequest() {}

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
}
