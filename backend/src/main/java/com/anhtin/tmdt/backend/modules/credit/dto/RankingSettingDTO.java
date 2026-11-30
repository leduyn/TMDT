package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.RankingSetting;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RankingSettingDTO {
    private Long id;
    private Integer appliedPeriodMonths;
    private Integer nextPeriodMonths;
    private LocalDateTime updatedAt;

    public static RankingSettingDTO fromEntity(RankingSetting s) {
        if (s == null) return null;
        return RankingSettingDTO.builder()
                .id(s.getId())
                .appliedPeriodMonths(s.getAppliedPeriodMonths())
                .nextPeriodMonths(s.getNextPeriodMonths())
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}

