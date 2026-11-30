package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.CreditPolicyConfig;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreditPolicyConfigDTO {
    private Long id;
    private String policyKey;
    private String policyName;
    private Double dailyOverdueInterestRate;
    private Integer gracePeriodDays;
    private Integer defaultDebtTermDays;
    private Integer pendingOrderHoldTimeoutHours;
    private Double acoinConversionRate;
    private Boolean isActive;
    private LocalDateTime updatedAt;
    private String updatedBy;

    public static CreditPolicyConfigDTO from(CreditPolicyConfig entity) {
        if (entity == null) return null;
        CreditPolicyConfigDTO dto = new CreditPolicyConfigDTO();
        dto.setId(entity.getId());
        dto.setPolicyKey(entity.getPolicyKey());
        dto.setPolicyName(entity.getPolicyName());
        dto.setDailyOverdueInterestRate(entity.getDailyOverdueInterestRate());
        dto.setGracePeriodDays(entity.getGracePeriodDays());
        dto.setDefaultDebtTermDays(entity.getDefaultDebtTermDays());
        dto.setPendingOrderHoldTimeoutHours(entity.getPendingOrderHoldTimeoutHours());
        dto.setAcoinConversionRate(entity.getAcoinConversionRate());
        dto.setIsActive(entity.getIsActive());
        dto.setUpdatedAt(entity.getUpdatedAt());
        dto.setUpdatedBy(entity.getUpdatedBy());
        return dto;
    }
}
