package com.anhtin.tmdt.backend.modules.activationincentive.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "activation_incentive_programs", indexes = {
    @Index(name = "idx_act_inc_prog_code", columnList = "code"),
    @Index(name = "idx_act_inc_prog_status", columnList = "status"),
    @Index(name = "idx_act_inc_prog_dates", columnList = "startDate, endDate")
})
public class ActivationIncentiveProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 50)
    private String code; // KICHHOAT_xxxx

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "app_display_name", nullable = false, length = 100)
    private String appDisplayName;

    @Column(name = "customer_type", nullable = false, length = 50)
    private String customerType = "WHOLESALE"; // Mặc định Khách bán Sỉ

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ProgramStatus status = ProgramStatus.DRAFT;

    @Column(name = "evaluation_days", nullable = false)
    private Integer evaluationDays; // Số ngày xét [n]

    @Column(name = "min_orders", nullable = false)
    private Integer minOrders; // Số đơn tối thiểu [m]

    @Column(name = "reward_rate", nullable = false)
    private Double rewardRate; // Tỷ lệ ưu đãi % (vd: 1.5%)

    @Column(name = "max_reward_amount")
    private Double maxRewardAmount; // Mức trần ưu đãi tối đa (nullable)

    // Đối tượng áp dụng
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "activation_incentive_regions", joinColumns = @JoinColumn(name = "program_id"))
    @Column(name = "region_id")
    private List<Long> regionIds = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "activation_incentive_provinces", joinColumns = @JoinColumn(name = "program_id"))
    @Column(name = "province_name")
    private List<String> provinceNames = new ArrayList<>(); // Tỉnh thành trước sáp nhập

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "activation_incentive_excluded_agencies", joinColumns = @JoinColumn(name = "program_id"))
    @Column(name = "agency_id")
    private List<Long> excludedAgencyIds = new ArrayList<>(); // Khách hàng loại trừ

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ActivationIncentiveProgram() {}

    // Getters and Setters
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

    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
