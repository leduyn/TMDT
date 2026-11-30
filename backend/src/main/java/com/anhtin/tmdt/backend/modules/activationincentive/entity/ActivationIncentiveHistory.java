package com.anhtin.tmdt.backend.modules.activationincentive.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "activation_incentive_histories", indexes = {
    @Index(name = "idx_act_inc_hist_prog", columnList = "program_id")
})
public class ActivationIncentiveHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private ActivationIncentiveProgram program;

    @Column(name = "version_number", nullable = false)
    private Integer versionNumber;

    @Column(name = "effective_from")
    private LocalDateTime effectiveFrom;

    @Column(name = "effective_to")
    private LocalDateTime effectiveTo;

    @Column(length = 1000)
    private String notes; // Ghi chú điều chỉnh

    @Column(name = "updated_by", length = 100)
    private String updatedBy; // Người cập nhật

    @Column(name = "program_status", length = 30)
    private String programStatus;

    @Column(name = "snapshot_json", columnDefinition = "TEXT")
    private String snapshotJson; // Lưu toàn bộ thông tin cấu hình tại thời điểm điều chỉnh

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public ActivationIncentiveHistory() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ActivationIncentiveProgram getProgram() { return program; }
    public void setProgram(ActivationIncentiveProgram program) { this.program = program; }

    public Integer getVersionNumber() { return versionNumber; }
    public void setVersionNumber(Integer versionNumber) { this.versionNumber = versionNumber; }

    public LocalDateTime getEffectiveFrom() { return effectiveFrom; }
    public void setEffectiveFrom(LocalDateTime effectiveFrom) { this.effectiveFrom = effectiveFrom; }

    public LocalDateTime getEffectiveTo() { return effectiveTo; }
    public void setEffectiveTo(LocalDateTime effectiveTo) { this.effectiveTo = effectiveTo; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(String updatedBy) { this.updatedBy = updatedBy; }

    public String getProgramStatus() { return programStatus; }
    public void setProgramStatus(String programStatus) { this.programStatus = programStatus; }

    public String getSnapshotJson() { return snapshotJson; }
    public void setSnapshotJson(String snapshotJson) { this.snapshotJson = snapshotJson; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
