package com.anhtin.tmdt.backend.modules.notification.dto;

public class RegisterDeviceTokenRequest {
    private String expoPushToken;
    private String platform;
    private String deviceName;

    public String getExpoPushToken() { return expoPushToken; }
    public void setExpoPushToken(String expoPushToken) { this.expoPushToken = expoPushToken; }
    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }
    public String getDeviceName() { return deviceName; }
    public void setDeviceName(String deviceName) { this.deviceName = deviceName; }
}
