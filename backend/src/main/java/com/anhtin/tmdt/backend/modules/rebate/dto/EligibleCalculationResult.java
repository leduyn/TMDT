package com.anhtin.tmdt.backend.modules.rebate.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EligibleCalculationResult {
    private double eligibleAmount;
    private int eligibleQuantity;
    private double excludedAmount;
    private String excludedDetailJson;
}
