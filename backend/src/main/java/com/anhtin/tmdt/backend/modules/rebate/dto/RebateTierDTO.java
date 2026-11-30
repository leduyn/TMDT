package com.anhtin.tmdt.backend.modules.rebate.dto;

import lombok.Data;

@Data
public class RebateTierDTO {
    private Long id;
    private Integer tierIndex;
    private Double minThreshold;
    private Double maxThreshold;
    private Double rewardRate;
    private Double bonusFixedAmount;
    private String tierLabel;
}
