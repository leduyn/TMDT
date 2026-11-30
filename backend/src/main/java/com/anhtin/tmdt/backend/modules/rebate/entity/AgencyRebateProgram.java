package com.anhtin.tmdt.backend.modules.rebate.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "agency_rebate_programs")
public class AgencyRebateProgram {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_metric", nullable = false, length = 30)
    private RebateTargetMetric targetMetric = RebateTargetMetric.REVENUE;

    @Enumerated(EnumType.STRING)
    @Column(name = "calculation_method", nullable = false, length = 30)
    private RebateCalculationMethod calculationMethod = RebateCalculationMethod.HIGHEST_TIER_FULL;

    @Enumerated(EnumType.STRING)
    @Column(name = "rebate_type", nullable = false, length = 30)
    private RebateType rebateType = RebateType.PERCENTAGE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RebateProgramStatus status = RebateProgramStatus.ACTIVE;

    private boolean active = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @OneToMany(mappedBy = "program", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("tierIndex ASC")
    private List<AgencyRebateTier> tiers = new ArrayList<>();

    @OneToOne(mappedBy = "program", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private AgencyRebateAudienceFilter audienceFilter;

    @OneToMany(mappedBy = "program", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<AgencyRebateProductExclusion> exclusions = new ArrayList<>();

    public AgencyRebateProgram() {}

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public RebateTargetMetric getTargetMetric() { return targetMetric; }
    public void setTargetMetric(RebateTargetMetric targetMetric) { this.targetMetric = targetMetric; }

    public RebateCalculationMethod getCalculationMethod() { return calculationMethod; }
    public void setCalculationMethod(RebateCalculationMethod calculationMethod) { this.calculationMethod = calculationMethod; }

    public RebateType getRebateType() { return rebateType; }
    public void setRebateType(RebateType rebateType) { this.rebateType = rebateType; }

    public RebateProgramStatus getStatus() { return status; }
    public void setStatus(RebateProgramStatus status) { this.status = status; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public List<AgencyRebateTier> getTiers() { return tiers; }
    public void setTiers(List<AgencyRebateTier> tiers) { this.tiers = tiers; }

    public AgencyRebateAudienceFilter getAudienceFilter() { return audienceFilter; }
    public void setAudienceFilter(AgencyRebateAudienceFilter audienceFilter) { this.audienceFilter = audienceFilter; }

    public List<AgencyRebateProductExclusion> getExclusions() { return exclusions; }
    public void setExclusions(List<AgencyRebateProductExclusion> exclusions) { this.exclusions = exclusions; }
}
