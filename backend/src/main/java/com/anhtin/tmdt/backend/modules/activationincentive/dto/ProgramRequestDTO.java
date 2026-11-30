package com.anhtin.tmdt.backend.modules.activationincentive.dto;

import java.time.LocalDateTime;
import java.util.List;

public class ProgramRequestDTO {
    private String name;
    private String appDisplayName;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String description;
    private Integer evaluationDays;
    private Integer minOrders;
    private Double rewardRate;
    private Double maxRewardAmount;
    private List<Long> regionIds;
    private List<String> provinceNames;
    private List<Long> excludedAgencyIds;
    private String notes; // Ghi chú điều chỉnh

    public ProgramRequestDTO() {}

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAppDisplayName() { return appDisplayName; }
    public void setAppDisplayName(String appDisplayName) { this.appDisplayName = appDisplayName; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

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

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
