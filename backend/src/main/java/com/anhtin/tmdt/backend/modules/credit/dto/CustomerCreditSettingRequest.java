package com.anhtin.tmdt.backend.modules.credit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerCreditSettingRequest {
    private Long agencyId;
    private String agencyCode;
    private String agencyName;
    private Double creditLimit;
    private Integer debtTermDays;
    private LocalDateTime effectiveFrom;
    private String note;
}

