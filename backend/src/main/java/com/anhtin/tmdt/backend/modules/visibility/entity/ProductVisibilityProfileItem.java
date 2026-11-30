package com.anhtin.tmdt.backend.modules.visibility.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_visibility_profile_items", uniqueConstraints = {
    @UniqueConstraint(name = "uq_pv_profile_item", columnNames = {"profile_id", "target_type", "target_id"})
})
public class ProductVisibilityProfileItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "profile_id", nullable = false)
    private ProductVisibilityProfile profile;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false, length = 20)
    private VisibilityTargetType targetType;

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VisibilityAction action;

    @Column(name = "effective_at", nullable = false)
    private LocalDateTime effectiveAt = LocalDateTime.now();

    @Column(name = "last_schedule_id")
    private Long lastScheduleId;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ProductVisibilityProfile getProfile() { return profile; }
    public void setProfile(ProductVisibilityProfile profile) { this.profile = profile; }
    public VisibilityTargetType getTargetType() { return targetType; }
    public void setTargetType(VisibilityTargetType targetType) { this.targetType = targetType; }
    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public VisibilityAction getAction() { return action; }
    public void setAction(VisibilityAction action) { this.action = action; }
    public LocalDateTime getEffectiveAt() { return effectiveAt; }
    public void setEffectiveAt(LocalDateTime effectiveAt) { this.effectiveAt = effectiveAt; }
    public Long getLastScheduleId() { return lastScheduleId; }
    public void setLastScheduleId(Long lastScheduleId) { this.lastScheduleId = lastScheduleId; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

