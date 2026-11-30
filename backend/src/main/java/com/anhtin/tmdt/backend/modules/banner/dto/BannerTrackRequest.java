package com.anhtin.tmdt.backend.modules.banner.dto;

import jakarta.validation.constraints.NotBlank;

public class BannerTrackRequest {
    @NotBlank(message = "eventType không được để trống")
    private String eventType; // IMPRESSION, CLICK, DISMISS
    private String deviceId;
    private String sessionId;
    private Long slideId;

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }

    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }

    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }

    public Long getSlideId() { return slideId; }
    public void setSlideId(Long slideId) { this.slideId = slideId; }
}

