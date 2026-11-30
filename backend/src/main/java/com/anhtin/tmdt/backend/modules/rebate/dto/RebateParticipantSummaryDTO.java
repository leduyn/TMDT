package com.anhtin.tmdt.backend.modules.rebate.dto;

import com.anhtin.tmdt.backend.modules.rebate.entity.RebateCalculationMethod;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateParticipantStatus;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateTargetMetric;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateType;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class RebateParticipantSummaryDTO {
    private Long id;
    private Long programId;
    private String programCode;
    private String programName;
    private LocalDateTime programStartDate;
    private LocalDateTime programEndDate;
    private RebateTargetMetric targetMetric;
    private RebateCalculationMethod calculationMethod;
    private RebateType rebateType;

    private Long agencyId;
    private String agencyName;
    private String agencyCode;
    private String agencyPhone;
    private String province;
    private String rankLevel;

    private Double eligibleRevenue;
    private Integer eligibleQuantity;
    private Integer orderCount;

    private Long currentTierId;
    private String currentTierLabel;
    private Double currentRebateRate;
    private Double estimatedRebateAmount;
    private Double finalApprovedAmount;
    private Double paidAmount;
    private Double remainingPayoutAmount;

    private String nextTierLabel;
    private Double nextTierThreshold;
    private Double nextTierRate;
    private List<RebateTierDTO> tiers;

    private RebateParticipantStatus status;
    private LocalDateTime updatedAt;
}
