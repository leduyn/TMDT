package com.anhtin.tmdt.backend.modules.transporter.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "transporter_routes")
public class TransporterRoute {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "transporter_id", nullable = false)
    private Transporter transporter;

    @Column(name = "route_name")
    private String routeName;

    @Column(name = "origin_address_id")
    private Long originAddressId;

    @Column(name = "origin_province_code")
    private Long originProvinceCode;

    @Column(name = "origin_province_name")
    private String originProvinceName;

    @Column(name = "origin_ward_code")
    private Long originWardCode;

    @Column(name = "origin_ward_name")
    private String originWardName;

    @Column(name = "dest_address_id")
    private Long destAddressId;

    @Column(name = "dest_province_code")
    private Long destProvinceCode;

    @Column(name = "dest_province_name")
    private String destProvinceName;

    @Column(name = "dest_ward_code")
    private Long destWardCode;

    @Column(name = "dest_ward_name")
    private String destWardName;

    @Column(name = "delivery_days")
    private Integer deliveryDays;

    private Boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public TransporterRoute() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Transporter getTransporter() { return transporter; }
    public void setTransporter(Transporter transporter) { this.transporter = transporter; }
    public String getRouteName() { return routeName; }
    public void setRouteName(String routeName) { this.routeName = routeName; }
    public Long getOriginAddressId() { return originAddressId; }
    public void setOriginAddressId(Long originAddressId) { this.originAddressId = originAddressId; }
    public Long getOriginProvinceCode() { return originProvinceCode; }
    public void setOriginProvinceCode(Long originProvinceCode) { this.originProvinceCode = originProvinceCode; }
    public String getOriginProvinceName() { return originProvinceName; }
    public void setOriginProvinceName(String originProvinceName) { this.originProvinceName = originProvinceName; }
    public Long getOriginWardCode() { return originWardCode; }
    public void setOriginWardCode(Long originWardCode) { this.originWardCode = originWardCode; }
    public String getOriginWardName() { return originWardName; }
    public void setOriginWardName(String originWardName) { this.originWardName = originWardName; }
    public Long getDestAddressId() { return destAddressId; }
    public void setDestAddressId(Long destAddressId) { this.destAddressId = destAddressId; }
    public Long getDestProvinceCode() { return destProvinceCode; }
    public void setDestProvinceCode(Long destProvinceCode) { this.destProvinceCode = destProvinceCode; }
    public String getDestProvinceName() { return destProvinceName; }
    public void setDestProvinceName(String destProvinceName) { this.destProvinceName = destProvinceName; }
    public Long getDestWardCode() { return destWardCode; }
    public void setDestWardCode(Long destWardCode) { this.destWardCode = destWardCode; }
    public String getDestWardName() { return destWardName; }
    public void setDestWardName(String destWardName) { this.destWardName = destWardName; }
    public Integer getDeliveryDays() { return deliveryDays; }
    public void setDeliveryDays(Integer deliveryDays) { this.deliveryDays = deliveryDays; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}