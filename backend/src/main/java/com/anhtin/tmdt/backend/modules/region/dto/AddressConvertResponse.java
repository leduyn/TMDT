package com.anhtin.tmdt.backend.modules.region.dto;

import java.util.List;

public class AddressConvertResponse {
    private String originalAddress;
    private String convertedAddress;
    private String legacyFullAddress;
    private boolean success;
    private String message;

    // Target = converted result
    private String targetProvince;
    private String targetDistrict;
    private String targetWard;
    private Long targetProvinceCode;
    private Long targetDistrictCode;
    private Long targetWardCode;

    // Original = parsed original input (for saving legacy+current)
    private String originalProvince;
    private String originalDistrict;
    private String originalWard;
    private Long originalProvinceCode;
    private Long originalDistrictCode;
    private Long originalWardCode;

    private List<CandidateLegacyWardDTO> candidateLegacyWards;
    private List<CurrentRegionDTO> candidateCurrentWards;

    public AddressConvertResponse() {}

    public String getOriginalAddress() { return originalAddress; }
    public void setOriginalAddress(String originalAddress) { this.originalAddress = originalAddress; }

    public String getConvertedAddress() { return convertedAddress; }
    public void setConvertedAddress(String convertedAddress) { this.convertedAddress = convertedAddress; }

    public String getLegacyFullAddress() { return legacyFullAddress; }
    public void setLegacyFullAddress(String legacyFullAddress) { this.legacyFullAddress = legacyFullAddress; }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getTargetProvince() { return targetProvince; }
    public void setTargetProvince(String targetProvince) { this.targetProvince = targetProvince; }

    public String getTargetDistrict() { return targetDistrict; }
    public void setTargetDistrict(String targetDistrict) { this.targetDistrict = targetDistrict; }

    public String getTargetWard() { return targetWard; }
    public void setTargetWard(String targetWard) { this.targetWard = targetWard; }

    public Long getTargetProvinceCode() { return targetProvinceCode; }
    public void setTargetProvinceCode(Long targetProvinceCode) { this.targetProvinceCode = targetProvinceCode; }

    public Long getTargetDistrictCode() { return targetDistrictCode; }
    public void setTargetDistrictCode(Long targetDistrictCode) { this.targetDistrictCode = targetDistrictCode; }

    public Long getTargetWardCode() { return targetWardCode; }
    public void setTargetWardCode(Long targetWardCode) { this.targetWardCode = targetWardCode; }

    public String getOriginalProvince() { return originalProvince; }
    public void setOriginalProvince(String originalProvince) { this.originalProvince = originalProvince; }

    public String getOriginalDistrict() { return originalDistrict; }
    public void setOriginalDistrict(String originalDistrict) { this.originalDistrict = originalDistrict; }

    public String getOriginalWard() { return originalWard; }
    public void setOriginalWard(String originalWard) { this.originalWard = originalWard; }

    public Long getOriginalProvinceCode() { return originalProvinceCode; }
    public void setOriginalProvinceCode(Long originalProvinceCode) { this.originalProvinceCode = originalProvinceCode; }

    public Long getOriginalDistrictCode() { return originalDistrictCode; }
    public void setOriginalDistrictCode(Long originalDistrictCode) { this.originalDistrictCode = originalDistrictCode; }

    public Long getOriginalWardCode() { return originalWardCode; }
    public void setOriginalWardCode(Long originalWardCode) { this.originalWardCode = originalWardCode; }

    public List<CandidateLegacyWardDTO> getCandidateLegacyWards() { return candidateLegacyWards; }
    public void setCandidateLegacyWards(List<CandidateLegacyWardDTO> candidateLegacyWards) { this.candidateLegacyWards = candidateLegacyWards; }

    public List<CurrentRegionDTO> getCandidateCurrentWards() { return candidateCurrentWards; }
    public void setCandidateCurrentWards(List<CurrentRegionDTO> candidateCurrentWards) { this.candidateCurrentWards = candidateCurrentWards; }
}
