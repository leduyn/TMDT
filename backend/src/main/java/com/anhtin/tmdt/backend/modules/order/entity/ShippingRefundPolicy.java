package com.anhtin.tmdt.backend.modules.order.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "shipping_refund_policies")
public class ShippingRefundPolicy {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "effective_from", nullable = false)
    private LocalDateTime effectiveFrom;

    @Column(name = "effective_to")
    private LocalDateTime effectiveTo;

    @Column(name = "target_rank", length = 50, nullable = false)
    private String targetRank = "ALL"; // ALL, CHUA_XEP_HANG, THACH_ANH, HO_PHACH, NGOC_BICH, HONG_NGOC, THIEN_THACH

    @Column(name = "app_enabled")
    private Boolean appEnabled = true;

    @Column(name = "min_order_value_app")
    private Double minOrderValueApp = 0.0;

    @Column(name = "refund_note_app")
    private String refundNoteApp;

    @Column(name = "cms_enabled")
    private Boolean cmsEnabled = true;

    @Column(name = "min_order_value_cms")
    private Double minOrderValueCms = 0.0;

    @Column(name = "refund_note_cms")
    private String refundNoteCms;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private ShippingRefundPolicyStatus status = ShippingRefundPolicyStatus.DRAFT;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (updatedAt == null) updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public ShippingRefundPolicy() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDateTime getEffectiveFrom() { return effectiveFrom; }
    public void setEffectiveFrom(LocalDateTime effectiveFrom) { this.effectiveFrom = effectiveFrom; }
    public LocalDateTime getEffectiveTo() { return effectiveTo; }
    public void setEffectiveTo(LocalDateTime effectiveTo) { this.effectiveTo = effectiveTo; }
    public String getTargetRank() { return targetRank; }
    public void setTargetRank(String targetRank) { this.targetRank = targetRank; }
    public Boolean getAppEnabled() { return appEnabled; }
    public void setAppEnabled(Boolean appEnabled) { this.appEnabled = appEnabled; }
    public Double getMinOrderValueApp() { return minOrderValueApp; }
    public void setMinOrderValueApp(Double minOrderValueApp) { this.minOrderValueApp = minOrderValueApp; }
    public String getRefundNoteApp() { return refundNoteApp; }
    public void setRefundNoteApp(String refundNoteApp) { this.refundNoteApp = refundNoteApp; }
    public Boolean getCmsEnabled() { return cmsEnabled; }
    public void setCmsEnabled(Boolean cmsEnabled) { this.cmsEnabled = cmsEnabled; }
    public Double getMinOrderValueCms() { return minOrderValueCms; }
    public void setMinOrderValueCms(Double minOrderValueCms) { this.minOrderValueCms = minOrderValueCms; }
    public String getRefundNoteCms() { return refundNoteCms; }
    public void setRefundNoteCms(String refundNoteCms) { this.refundNoteCms = refundNoteCms; }
    public ShippingRefundPolicyStatus getStatus() { return status; }
    public void setStatus(ShippingRefundPolicyStatus status) { this.status = status; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

