package com.anhtin.tmdt.backend.modules.activationincentive.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "activation_incentive_participants", indexes = {
    @Index(name = "idx_act_inc_part_agency", columnList = "agency_id", unique = true),
    @Index(name = "idx_act_inc_part_prog", columnList = "program_id"),
    @Index(name = "idx_act_inc_part_status", columnList = "processingStatus, validityStatus"),
    @Index(name = "idx_act_inc_part_dates", columnList = "startDate, endDate")
})
public class ActivationIncentiveParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private ActivationIncentiveProgram program;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false, unique = true)
    private Agency agency; // Mỗi đại lý chỉ tham gia duy nhất 1 lần

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate; // Ngày bắt đầu xét (Ngày 1)

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate; // Ngày kết thúc xét (Ngày bắt đầu + n - 1)

    @Column(name = "evaluation_days", nullable = false)
    private Integer evaluationDays; // Snapshot số ngày xét [n]

    @Column(name = "min_orders", nullable = false)
    private Integer minOrders; // Snapshot số đơn tối thiểu [m]

    @Column(name = "reward_rate", nullable = false)
    private Double rewardRate; // Snapshot tỷ lệ ưu đãi %

    @Column(name = "max_reward_amount")
    private Double maxRewardAmount; // Snapshot mức trần (nullable)

    @Column(name = "participating_orders", nullable = false)
    private Integer participatingOrders = 0; // Số đơn Tôi bán đã ghi nhận

    @Column(name = "accumulated_revenue", nullable = false)
    private Double accumulatedRevenue = 0.0; // Doanh thu tích lũy

    @Column(name = "estimated_reward", nullable = false)
    private Double estimatedReward = 0.0; // Ưu đãi tạm tính

    @Column(name = "eligible_reward", nullable = false)
    private Double eligibleReward = 0.0; // Ưu đãi được hưởng chính thức (sau khi đóng khoảng xét)

    @Enumerated(EnumType.STRING)
    @Column(name = "validity_status", nullable = false, length = 30)
    private ValidityStatus validityStatus = ValidityStatus.ACTIVE; // ACTIVE: Còn hiệu lực, EXPIRED: Hết hiệu lực

    @Enumerated(EnumType.STRING)
    @Column(name = "processing_status", nullable = false, length = 30)
    private ProcessingStatus processingStatus = ProcessingStatus.ACCUMULATING; // ACCUMULATING, PENDING_PAYOUT, PAID, FAILED

    @Column(name = "payout_confirmed_at")
    private LocalDateTime payoutConfirmedAt; // Ngày giờ bấm Xác nhận chi

    @Column(name = "payout_confirmed_by")
    private Long payoutConfirmedBy; // ID người bấm Xác nhận chi

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ActivationIncentiveParticipant() {}

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public ActivationIncentiveProgram getProgram() { return program; }
    public void setProgram(ActivationIncentiveProgram program) { this.program = program; }

    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public Integer getEvaluationDays() { return evaluationDays; }
    public void setEvaluationDays(Integer evaluationDays) { this.evaluationDays = evaluationDays; }

    public Integer getMinOrders() { return minOrders; }
    public void setMinOrders(Integer minOrders) { this.minOrders = minOrders; }

    public Double getRewardRate() { return rewardRate; }
    public void setRewardRate(Double rewardRate) { this.rewardRate = rewardRate; }

    public Double getMaxRewardAmount() { return maxRewardAmount; }
    public void setMaxRewardAmount(Double maxRewardAmount) { this.maxRewardAmount = maxRewardAmount; }

    public Integer getParticipatingOrders() { return participatingOrders; }
    public void setParticipatingOrders(Integer participatingOrders) { this.participatingOrders = participatingOrders; }

    public Double getAccumulatedRevenue() { return accumulatedRevenue; }
    public void setAccumulatedRevenue(Double accumulatedRevenue) { this.accumulatedRevenue = accumulatedRevenue; }

    public Double getEstimatedReward() { return estimatedReward; }
    public void setEstimatedReward(Double estimatedReward) { this.estimatedReward = estimatedReward; }

    public Double getEligibleReward() { return eligibleReward; }
    public void setEligibleReward(Double eligibleReward) { this.eligibleReward = eligibleReward; }

    public ValidityStatus getValidityStatus() { return validityStatus; }
    public void setValidityStatus(ValidityStatus validityStatus) { this.validityStatus = validityStatus; }

    public ProcessingStatus getProcessingStatus() { return processingStatus; }
    public void setProcessingStatus(ProcessingStatus processingStatus) { this.processingStatus = processingStatus; }

    public LocalDateTime getPayoutConfirmedAt() { return payoutConfirmedAt; }
    public void setPayoutConfirmedAt(LocalDateTime payoutConfirmedAt) { this.payoutConfirmedAt = payoutConfirmedAt; }

    public Long getPayoutConfirmedBy() { return payoutConfirmedBy; }
    public void setPayoutConfirmedBy(Long payoutConfirmedBy) { this.payoutConfirmedBy = payoutConfirmedBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
