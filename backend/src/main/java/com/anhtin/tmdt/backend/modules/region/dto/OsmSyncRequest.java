package com.anhtin.tmdt.backend.modules.region.dto;

import java.util.List;

public class OsmSyncRequest {
    private List<Long> provinceCodes;
    private List<DistrictRequest> districts;

    public List<Long> getProvinceCodes() { return provinceCodes; }
    public void setProvinceCodes(List<Long> provinceCodes) { this.provinceCodes = provinceCodes; }

    public List<DistrictRequest> getDistricts() { return districts; }
    public void setDistricts(List<DistrictRequest> districts) { this.districts = districts; }

    public static class DistrictRequest {
        private Long provinceCode;
        private Long districtCode;

        public Long getProvinceCode() { return provinceCode; }
        public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }

        public Long getDistrictCode() { return districtCode; }
        public void setDistrictCode(Long districtCode) { this.districtCode = districtCode; }
    }
}
