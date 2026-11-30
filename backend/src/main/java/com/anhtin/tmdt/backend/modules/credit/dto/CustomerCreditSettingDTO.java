package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.CreditSettingStatus;
import com.anhtin.tmdt.backend.modules.credit.entity.CustomerCreditSetting;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerCreditSettingDTO {
    private Long id;
    private Long agencyId;
    private String agencyCode;
    private String agencyName;
    private Double creditLimit;
    private Integer debtTermDays;
    private LocalDateTime effectiveFrom;
    private LocalDateTime effectiveTo;
    private CreditSettingStatus status;
    private String note;
    private String createdBy;
    private String updatedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static CustomerCreditSettingDTO fromEntity(CustomerCreditSetting s) {
        if (s == null) return null;
        return CustomerCreditSettingDTO.builder()
                .id(s.getId())
                .agencyId(s.getAgency() != null ? s.getAgency().getId() : null)
                .agencyCode(s.getAgencyCode())
                .agencyName(s.getAgencyName())
                .creditLimit(s.getCreditLimit())
                .debtTermDays(s.getDebtTermDays())
                .effectiveFrom(s.getEffectiveFrom())
                .effectiveTo(s.getEffectiveTo())
                .status(s.getStatus())
                .note(s.getNote())
                .createdBy(s.getCreatedBy())
                .updatedBy(s.getUpdatedBy())
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}

