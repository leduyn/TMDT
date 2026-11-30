package com.anhtin.tmdt.backend.modules.activationincentive.dto;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProcessingStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ValidityStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class ParticipantStatsDTO {
    private Long id;
    private Long agencyId;
    private String agencyCode;
    private String agencyName;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer evaluationDays;
    private Integer participatingOrders;
    private Integer minOrders;
    private Double rewardRate;
    private Double accumulatedRevenue;
    private Double estimatedReward;
    private Double eligibleReward;
    private ValidityStatus validityStatus;
    private ProcessingStatus processingStatus;
    private LocalDateTime payoutConfirmedAt;

    public ParticipantStatsDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }

    public String getAgencyCode() { return agencyCode; }
    public void setAgencyCode(String agencyCode) { this.agencyCode = agencyCode; }

    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public Integer getEvaluationDays() { return evaluationDays; }
    public void setEvaluationDays(Integer evaluationDays) { this.evaluationDays = evaluationDays; }

    public Integer getParticipatingOrders() { return participatingOrders; }
    public void setParticipatingOrders(Integer participatingOrders) { this.participatingOrders = participatingOrders; }

    public Integer getMinOrders() { return minOrders; }
    public void setMinOrders(Integer minOrders) { this.minOrders = minOrders; }

    public Double getRewardRate() { return rewardRate; }
    public void setRewardRate(Double rewardRate) { this.rewardRate = rewardRate; }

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
}
