package com.anhtin.tmdt.backend.modules.rebate.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "agency_rebate_product_exclusions")
public class AgencyRebateProductExclusion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    private AgencyRebateProgram program;

    @Enumerated(EnumType.STRING)
    @Column(name = "exclusion_type", nullable = false, length = 30)
    private RebateExclusionType exclusionType; // PRODUCT, CATEGORY, BRAND

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Column(name = "target_name", length = 255)
    private String targetName;

    @Column(length = 255)
    private String reason;

    public AgencyRebateProductExclusion() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateProgram getProgram() { return program; }
    public void setProgram(AgencyRebateProgram program) { this.program = program; }

    public RebateExclusionType getExclusionType() { return exclusionType; }
    public void setExclusionType(RebateExclusionType exclusionType) { this.exclusionType = exclusionType; }

    public Long getTargetId() { return targetId; }
    public void setTargetId(Long targetId) { this.targetId = targetId; }

    public String getTargetName() { return targetName; }
    public void setTargetName(String targetName) { this.targetName = targetName; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
