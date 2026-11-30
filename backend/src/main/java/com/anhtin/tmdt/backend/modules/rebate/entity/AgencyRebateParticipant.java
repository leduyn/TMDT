package com.anhtin.tmdt.backend.modules.rebate.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "agency_rebate_participants",
       uniqueConstraints = @UniqueConstraint(name = "uk_rebate_program_agency", columnNames = {"program_id", "agency_id"}))
public class AgencyRebateParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private AgencyRebateProgram program;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @Column(name = "eligible_revenue")
    private Double eligibleRevenue = 0.0;

    @Column(name = "eligible_quantity")
    private Integer eligibleQuantity = 0;

    @Column(name = "order_count")
    private Integer orderCount = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_tier_id")
    private AgencyRebateTier currentTier;

    @Column(name = "current_rebate_rate")
    private Double currentRebateRate = 0.0;

    @Column(name = "estimated_rebate_amount")
    private Double estimatedRebateAmount = 0.0;

    @Column(name = "final_approved_amount")
    private Double finalApprovedAmount = 0.0;

    @Column(name = "paid_amount")
    private Double paidAmount = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RebateParticipantStatus status = RebateParticipantStatus.IN_PROGRESS;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public AgencyRebateParticipant() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateProgram getProgram() { return program; }
    public void setProgram(AgencyRebateProgram program) { this.program = program; }

    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }

    public Double getEligibleRevenue() { return eligibleRevenue != null ? eligibleRevenue : 0.0; }
    public void setEligibleRevenue(Double eligibleRevenue) { this.eligibleRevenue = eligibleRevenue; }

    public Integer getEligibleQuantity() { return eligibleQuantity != null ? eligibleQuantity : 0; }
    public void setEligibleQuantity(Integer eligibleQuantity) { this.eligibleQuantity = eligibleQuantity; }

    public Integer getOrderCount() { return orderCount != null ? orderCount : 0; }
    public void setOrderCount(Integer orderCount) { this.orderCount = orderCount; }

    public AgencyRebateTier getCurrentTier() { return currentTier; }
    public void setCurrentTier(AgencyRebateTier currentTier) { this.currentTier = currentTier; }

    public Double getCurrentRebateRate() { return currentRebateRate != null ? currentRebateRate : 0.0; }
    public void setCurrentRebateRate(Double currentRebateRate) { this.currentRebateRate = currentRebateRate; }

    public Double getEstimatedRebateAmount() { return estimatedRebateAmount != null ? estimatedRebateAmount : 0.0; }
    public void setEstimatedRebateAmount(Double estimatedRebateAmount) { this.estimatedRebateAmount = estimatedRebateAmount; }

    public Double getFinalApprovedAmount() { return finalApprovedAmount != null ? finalApprovedAmount : 0.0; }
    public void setFinalApprovedAmount(Double finalApprovedAmount) { this.finalApprovedAmount = finalApprovedAmount; }

    public Double getPaidAmount() { return paidAmount != null ? paidAmount : 0.0; }
    public void setPaidAmount(Double paidAmount) { this.paidAmount = paidAmount; }

    public RebateParticipantStatus getStatus() { return status; }
    public void setStatus(RebateParticipantStatus status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
