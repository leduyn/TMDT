package com.anhtin.tmdt.backend.modules.transporter.dto;

public class TransporterRouteRequest {
    private Long transporterId;
    private String routeName;
    private Long originAddressId;
    private Long originProvinceCode;
    private String originProvinceName;
    private Long originWardCode;
    private String originWardName;
    private Long destAddressId;
    private Long destProvinceCode;
    private String destProvinceName;
    private Long destWardCode;
    private String destWardName;
    private Integer deliveryDays;
    private Boolean active;

    public TransporterRouteRequest() {}

    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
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
}