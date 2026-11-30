package com.anhtin.tmdt.backend.modules.rebate.dto;

import com.anhtin.tmdt.backend.modules.rebate.entity.RebateCalculationMethod;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateProgramStatus;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateTargetMetric;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateType;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class AgencyRebateProgramDTO {
    private Long id;
    private String code;
    private String name;
    private String description;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private RebateTargetMetric targetMetric = RebateTargetMetric.REVENUE;
    private RebateCalculationMethod calculationMethod = RebateCalculationMethod.HIGHEST_TIER_FULL;
    private RebateType rebateType = RebateType.PERCENTAGE;
    private RebateProgramStatus status = RebateProgramStatus.ACTIVE;
    private boolean active = true;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private List<RebateTierDTO> tiers;
    private RebateAudienceFilterDTO audienceFilter;
    private List<RebateProductExclusionDTO> exclusions;
    private Integer participantCount;
}
