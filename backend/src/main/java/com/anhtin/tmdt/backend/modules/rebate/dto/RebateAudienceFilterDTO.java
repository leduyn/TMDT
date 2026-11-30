package com.anhtin.tmdt.backend.modules.rebate.dto;

import lombok.Data;

@Data
public class RebateAudienceFilterDTO {
    private Long id;
    private String agencyTypes; // ALL, WHOLESALE, RETAIL
    private String rankLevels; // ALL, BRONZE, SILVER, GOLD, PLATINUM, DIAMOND
    private String provinces; // ALL hoặc danh sách tỉnh
    private String specificAgencyIds;
    private String excludedAgencyIds;
}
