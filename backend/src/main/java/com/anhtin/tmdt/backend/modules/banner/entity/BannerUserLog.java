package com.anhtin.tmdt.backend.modules.banner.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "banner_user_logs", indexes = {
    @Index(name = "idx_banner_log_principal", columnList = "banner_id, principal_type, principal_id"),
    @Index(name = "idx_banner_log_device", columnList = "banner_id, device_id")
})
public class BannerUserLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "banner_id", nullable = false)
    private Long bannerId;

    @Column(name = "principal_type", nullable = false, length = 30)
    private String principalType; // USER, AGENCY, AGENCY_STAFF, GUEST

    @Column(name = "principal_id")
    private Long principalId;

    @Column(name = "device_id", length = 120)
    private String deviceId;

    @Column(name = "last_session_id", length = 120)
    private String lastSessionId;

    @Column(name = "impression_count", nullable = false)
    private Integer impressionCount = 0;

    @Column(name = "click_count", nullable = false)
    private Integer clickCount = 0;

    @Column(name = "dismiss_count", nullable = false)
    private Integer dismissCount = 0;

    @Column(name = "first_shown_at")
    private LocalDateTime firstShownAt;

    @Column(name = "last_shown_at")
    private LocalDateTime lastShownAt;

    @Column(name = "last_clicked_at")
    private LocalDateTime lastClickedAt;

    @Column(name = "last_dismissed_at")
    private LocalDateTime lastDismissedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getBannerId() { return bannerId; }
    public void setBannerId(Long bannerId) { this.bannerId = bannerId; }

    public String getPrincipalType() { return principalType; }
    public void setPrincipalType(String principalType) { this.principalType = principalType; }

    public Long getPrincipalId() { return principalId; }
    public void setPrincipalId(Long principalId) { this.principalId = principalId; }

    public String getDeviceId() { return deviceId; }
    public void setDeviceId(String deviceId) { this.deviceId = deviceId; }

    public String getLastSessionId() { return lastSessionId; }
    public void setLastSessionId(String lastSessionId) { this.lastSessionId = lastSessionId; }

    public Integer getImpressionCount() { return impressionCount; }
    public void setImpressionCount(Integer impressionCount) { this.impressionCount = impressionCount; }

    public Integer getClickCount() { return clickCount; }
    public void setClickCount(Integer clickCount) { this.clickCount = clickCount; }

    public Integer getDismissCount() { return dismissCount; }
    public void setDismissCount(Integer dismissCount) { this.dismissCount = dismissCount; }

    public LocalDateTime getFirstShownAt() { return firstShownAt; }
    public void setFirstShownAt(LocalDateTime firstShownAt) { this.firstShownAt = firstShownAt; }

    public LocalDateTime getLastShownAt() { return lastShownAt; }
    public void setLastShownAt(LocalDateTime lastShownAt) { this.lastShownAt = lastShownAt; }

    public LocalDateTime getLastClickedAt() { return lastClickedAt; }
    public void setLastClickedAt(LocalDateTime lastClickedAt) { this.lastClickedAt = lastClickedAt; }

    public LocalDateTime getLastDismissedAt() { return lastDismissedAt; }
    public void setLastDismissedAt(LocalDateTime lastDismissedAt) { this.lastDismissedAt = lastDismissedAt; }
}

