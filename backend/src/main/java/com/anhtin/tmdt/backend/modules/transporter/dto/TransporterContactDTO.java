package com.anhtin.tmdt.backend.modules.transporter.dto;

import com.anhtin.tmdt.backend.modules.transporter.entity.TransporterContact;

public class TransporterContactDTO {
    private Long id;
    private Long transporterId;
    private String name;
    private String phone;
    private String position;
    private Boolean isPrimary;

    public TransporterContactDTO() {}

    public TransporterContactDTO(TransporterContact c) {
        this.id = c.getId();
        this.transporterId = c.getTransporter() != null ? c.getTransporter().getId() : null;
        this.name = c.getName();
        this.phone = c.getPhone();
        this.position = c.getPosition();
        this.isPrimary = c.getIsPrimary();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getPosition() { return position; }
    public void setPosition(String position) { this.position = position; }
    public Boolean getIsPrimary() { return isPrimary; }
    public void setIsPrimary(Boolean isPrimary) { this.isPrimary = isPrimary; }
}