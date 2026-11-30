package com.anhtin.tmdt.backend.modules.rebate.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "agency_rebate_tiers")
public class AgencyRebateTier {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private AgencyRebateProgram program;

    @Column(name = "tier_index", nullable = false)
    private Integer tierIndex = 1;

    @Column(name = "min_threshold", nullable = false)
    private Double minThreshold = 0.0;

    @Column(name = "max_threshold")
    private Double maxThreshold; // null = không giới hạn

    @Column(name = "reward_rate", nullable = false)
    private Double rewardRate = 0.0; // % hoặc VNĐ/cái

    @Column(name = "bonus_fixed_amount")
    private Double bonusFixedAmount = 0.0;

    @Column(name = "tier_label", length = 100)
    private String tierLabel;

    public AgencyRebateTier() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateProgram getProgram() { return program; }
    public void setProgram(AgencyRebateProgram program) { this.program = program; }

    public Integer getTierIndex() { return tierIndex; }
    public void setTierIndex(Integer tierIndex) { this.tierIndex = tierIndex; }

    public Double getMinThreshold() { return minThreshold; }
    public void setMinThreshold(Double minThreshold) { this.minThreshold = minThreshold; }

    public Double getMaxThreshold() { return maxThreshold; }
    public void setMaxThreshold(Double maxThreshold) { this.maxThreshold = maxThreshold; }

    public Double getRewardRate() { return rewardRate; }
    public void setRewardRate(Double rewardRate) { this.rewardRate = rewardRate; }

    public Double getBonusFixedAmount() { return bonusFixedAmount; }
    public void setBonusFixedAmount(Double bonusFixedAmount) { this.bonusFixedAmount = bonusFixedAmount; }

    public String getTierLabel() { return tierLabel; }
    public void setTierLabel(String tierLabel) { this.tierLabel = tierLabel; }
}
