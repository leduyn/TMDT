package com.anhtin.tmdt.backend.modules.credit.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "ranking_settings")
@NoArgsConstructor
@AllArgsConstructor
public class RankingSetting {

    @Id
    private Long id = 1L;

    @Column(name = "applied_period_months", nullable = false)
    private Integer appliedPeriodMonths = 3;

    @Column(name = "next_period_months", nullable = false)
    private Integer nextPeriodMonths = 3;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Integer getAppliedPeriodMonths() { return appliedPeriodMonths; }
    public void setAppliedPeriodMonths(Integer appliedPeriodMonths) { this.appliedPeriodMonths = appliedPeriodMonths; }
    public Integer getNextPeriodMonths() { return nextPeriodMonths; }
    public void setNextPeriodMonths(Integer nextPeriodMonths) { this.nextPeriodMonths = nextPeriodMonths; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

