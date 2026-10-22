package com.anhtin.tmdt.backend.modules.transporter.dto;

import com.anhtin.tmdt.backend.modules.transporter.entity.Transporter;

import java.time.LocalDateTime;
import java.util.List;

public class TransporterDTO {
    private Long id;
    private String code;
    private String name;
    private String shortName;
    private String phone;
    private String email;
    private String contactPerson;
    private String note;
    private Long addressId;
    private Long provinceCode;
    private Long wardCode;
    private String provinceName;
    private String wardName;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<TransporterContactDTO> contacts;
    private List<TransporterRouteDTO> routes;
    private List<VehicleDTO> vehicles;
    private List<DriverDTO> drivers;

    public TransporterDTO() {}

    public TransporterDTO(Transporter t) {
        this.id = t.getId();
        this.code = t.getCode();
        this.name = t.getName();
        this.shortName = t.getShortName();
        this.phone = t.getPhone();
        this.email = t.getEmail();
        this.contactPerson = t.getContactPerson();
        this.note = t.getNote();
        this.addressId = t.getAddressId();
        this.provinceCode = t.getProvinceCode();
        this.wardCode = t.getWardCode();
        this.provinceName = t.getProvinceName();
        this.wardName = t.getWardName();
        this.status = t.getStatus() != null ? t.getStatus().name() : "ACTIVE";
        this.createdAt = t.getCreatedAt();
        this.updatedAt = t.getUpdatedAt();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getShortName() { return shortName; }
    public void setShortName(String shortName) { this.shortName = shortName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getContactPerson() { return contactPerson; }
    public void setContactPerson(String contactPerson) { this.contactPerson = contactPerson; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Long getAddressId() { return addressId; }
    public void setAddressId(Long addressId) { this.addressId = addressId; }
    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
    public Long getWardCode() { return wardCode; }
    public void setWardCode(Long wardCode) { this.wardCode = wardCode; }
    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
    public String getWardName() { return wardName; }
    public void setWardName(String wardName) { this.wardName = wardName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    public List<TransporterContactDTO> getContacts() { return contacts; }
    public void setContacts(List<TransporterContactDTO> contacts) { this.contacts = contacts; }
    public List<TransporterRouteDTO> getRoutes() { return routes; }
    public void setRoutes(List<TransporterRouteDTO> routes) { this.routes = routes; }
    public List<VehicleDTO> getVehicles() { return vehicles; }
    public void setVehicles(List<VehicleDTO> vehicles) { this.vehicles = vehicles; }
    public List<DriverDTO> getDrivers() { return drivers; }
    public void setDrivers(List<DriverDTO> drivers) { this.drivers = drivers; }
}