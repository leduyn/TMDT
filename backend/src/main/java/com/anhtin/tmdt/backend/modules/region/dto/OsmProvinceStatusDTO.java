package com.anhtin.tmdt.backend.modules.region.dto;

import java.time.LocalDateTime;

public class OsmProvinceStatusDTO {
    private Long provinceCode;
    private String provinceName;
    private String status;
    private Integer totalElements;
    private String errorMessage;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;

    public Long getProvinceCode() { return provinceCode; }
    public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }

    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Integer getTotalElements() { return totalElements; }
    public void setTotalElements(Integer totalElements) { this.totalElements = totalElements; }

    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }

    public LocalDateTime getStartedAt() { return startedAt; }
    public void setStartedAt(LocalDateTime startedAt) { this.startedAt = startedAt; }

    public LocalDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }
}
