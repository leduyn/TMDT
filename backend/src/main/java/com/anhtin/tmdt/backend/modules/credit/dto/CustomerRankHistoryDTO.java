package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.CustomerRankHistory;
import com.anhtin.tmdt.backend.modules.credit.entity.RankChangeSource;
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
public class CustomerRankHistoryDTO {
    private Long id;
    private Long agencyId;
    private String agencyCode;
    private String agencyName;
    private String oldRank;
    private String newRank;
    private Double revenueEvaluated;
    private RankChangeSource source;
    private String note;
    private LocalDateTime changedAt;

    public static CustomerRankHistoryDTO fromEntity(CustomerRankHistory h) {
        if (h == null) return null;
        return CustomerRankHistoryDTO.builder()
                .id(h.getId())
                .agencyId(h.getAgency() != null ? h.getAgency().getId() : null)
                .agencyCode(h.getAgencyCode())
                .agencyName(h.getAgencyName())
                .oldRank(h.getOldRank())
                .newRank(h.getNewRank())
                .revenueEvaluated(h.getRevenueEvaluated())
                .source(h.getSource())
                .note(h.getNote())
                .changedAt(h.getChangedAt())
                .build();
    }
}

