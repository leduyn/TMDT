package com.anhtin.tmdt.backend.modules.rebate.dto;

import com.anhtin.tmdt.backend.modules.rebate.entity.RebateExclusionType;
import lombok.Data;

@Data
public class RebateProductExclusionDTO {
    private Long id;
    private RebateExclusionType exclusionType;
    private Long targetId;
    private String targetName;
    private String reason;
}
