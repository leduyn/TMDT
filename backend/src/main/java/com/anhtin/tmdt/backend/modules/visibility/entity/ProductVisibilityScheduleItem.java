package com.anhtin.tmdt.backend.modules.visibility.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "product_visibility_schedule_items")
public class ProductVisibilityScheduleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_id", nullable = false)
    private ProductVisibilitySchedule schedule;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false, length = 20)
    private VisibilityTargetType targetType;

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private VisibilityAction action;

    @Column(length = 500)
    private String note;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public ProductVisibilitySchedule getSchedule() { return schedule; }
    public void setSchedule(ProductVisibilitySchedule schedule) { this.schedule = schedule; }
    public VisibilityTargetType getTargetType() { return targetType; }
    public void setTargetType(VisibilityTargetType targetType) { this.targetType = targetType; }
    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }
    public VisibilityAction getAction() { return action; }
    public void setAction(VisibilityAction action) { this.action = action; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}

