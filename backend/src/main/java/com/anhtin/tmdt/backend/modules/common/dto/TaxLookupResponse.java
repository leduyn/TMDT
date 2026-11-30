package com.anhtin.tmdt.backend.modules.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaxLookupResponse {
    private String taxCode;
    private String companyName;
    private String shortName;
    private String address;
    private String provinceName;
    private String districtName;
    private String wardName;
    private String addressDetail;
    private String status;
    private boolean valid;
    private String message;
}
