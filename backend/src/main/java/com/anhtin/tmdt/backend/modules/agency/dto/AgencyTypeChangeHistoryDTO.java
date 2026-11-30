package com.anhtin.tmdt.backend.modules.agency.dto;

import java.time.LocalDateTime;

public class AgencyTypeChangeHistoryDTO {

    private Long id;
    private Long agencyId;
    private String oldType;
    private String newType;
    private String direction;
    private String status;
    private String changedByName;
    private String requestedByName;
    private String reviewedByName;
    private String reason;
    private String requestReason;
    private String rejectReason;
    private Integer termsVersion;
    private Double debtSnapshot;
    private Double guaranteeSnapshot;
    private LocalDateTime reviewedAt;
    private LocalDateTime createdAt;

    public AgencyTypeChangeHistoryDTO() {}

    public AgencyTypeChangeHistoryDTO(
        Long id, Long agencyId, String oldType, String newType,
        String changedByName, String reason, LocalDateTime createdAt
    ) {
        this.id = id;
        this.agencyId = agencyId;
        this.oldType = oldType;
        this.newType = newType;
        this.changedByName = changedByName;
        this.reason = reason;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public String getOldType() { return oldType; }
    public void setOldType(String oldType) { this.oldType = oldType; }
    public String getNewType() { return newType; }
    public void setNewType(String newType) { this.newType = newType; }
    public String getDirection() { return direction; }
    public void setDirection(String direction) { this.direction = direction; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getChangedByName() { return changedByName; }
    public void setChangedByName(String changedByName) { this.changedByName = changedByName; }
    public String getRequestedByName() { return requestedByName; }
    public void setRequestedByName(String requestedByName) { this.requestedByName = requestedByName; }
    public String getReviewedByName() { return reviewedByName; }
    public void setReviewedByName(String reviewedByName) { this.reviewedByName = reviewedByName; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getRequestReason() { return requestReason; }
    public void setRequestReason(String requestReason) { this.requestReason = requestReason; }
    public String getRejectReason() { return rejectReason; }
    public void setRejectReason(String rejectReason) { this.rejectReason = rejectReason; }
    public Integer getTermsVersion() { return termsVersion; }
    public void setTermsVersion(Integer termsVersion) { this.termsVersion = termsVersion; }
    public Double getDebtSnapshot() { return debtSnapshot; }
    public void setDebtSnapshot(Double debtSnapshot) { this.debtSnapshot = debtSnapshot; }
    public Double getGuaranteeSnapshot() { return guaranteeSnapshot; }
    public void setGuaranteeSnapshot(Double guaranteeSnapshot) { this.guaranteeSnapshot = guaranteeSnapshot; }
    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}