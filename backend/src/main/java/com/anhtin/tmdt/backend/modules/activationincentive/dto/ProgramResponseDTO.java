package com.anhtin.tmdt.backend.modules.activationincentive.dto;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProgramStatus;
import java.time.LocalDateTime;
import java.util.List;

public class ProgramResponseDTO {
    private Long id;
    private String code;
    private String name;
    private String appDisplayName;
    private String customerType;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String description;
    private ProgramStatus status;
    private Integer evaluationDays;
    private Integer minOrders;
    private Double rewardRate;
    private Double maxRewardAmount;
    private List<Long> regionIds;
    private List<String> provinceNames;
    private List<Long> excludedAgencyIds;
    private Long activeParticipantsCount;   // KH còn hiệu lực
    private Long expiredParticipantsCount;  // KH hết hiệu lực
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public ProgramResponseDTO() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAppDisplayName() { return appDisplayName; }
    public void setAppDisplayName(String appDisplayName) { this.appDisplayName = appDisplayName; }

    public String getCustomerType() { return customerType; }
    public void setCustomerType(String customerType) { this.customerType = customerType; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public ProgramStatus getStatus() { return status; }
    public void setStatus(ProgramStatus status) { this.status = status; }

    public Integer getEvaluationDays() { return evaluationDays; }
    public void setEvaluationDays(Integer evaluationDays) { this.evaluationDays = evaluationDays; }

    public Integer getMinOrders() { return minOrders; }
    public void setMinOrders(Integer minOrders) { this.minOrders = minOrders; }

    public Double getRewardRate() { return rewardRate; }
    public void setRewardRate(Double rewardRate) { this.rewardRate = rewardRate; }

    public Double getMaxRewardAmount() { return maxRewardAmount; }
    public void setMaxRewardAmount(Double maxRewardAmount) { this.maxRewardAmount = maxRewardAmount; }

    public List<Long> getRegionIds() { return regionIds; }
    public void setRegionIds(List<Long> regionIds) { this.regionIds = regionIds; }

    public List<String> getProvinceNames() { return provinceNames; }
    public void setProvinceNames(List<String> provinceNames) { this.provinceNames = provinceNames; }

    public List<Long> getExcludedAgencyIds() { return excludedAgencyIds; }
    public void setExcludedAgencyIds(List<Long> excludedAgencyIds) { this.excludedAgencyIds = excludedAgencyIds; }

    public Long getActiveParticipantsCount() { return activeParticipantsCount; }
    public void setActiveParticipantsCount(Long activeParticipantsCount) { this.activeParticipantsCount = activeParticipantsCount; }

    public Long getExpiredParticipantsCount() { return expiredParticipantsCount; }
    public void setExpiredParticipantsCount(Long expiredParticipantsCount) { this.expiredParticipantsCount = expiredParticipantsCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
