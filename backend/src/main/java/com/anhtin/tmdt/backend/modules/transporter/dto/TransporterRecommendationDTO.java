package com.anhtin.tmdt.backend.modules.transporter.dto;

import java.time.LocalDateTime;
import java.util.List;

public class TransporterRecommendationDTO {
    private TransporterDTO transporter;
    private Integer score;
    private List<String> reasonCodes;
    private Integer usageCount;
    private Integer completedCount;
    private LocalDateTime lastUsedAt;
    private TripDTO matchedTrip;

    public TransporterRecommendationDTO() {}

    public TransporterDTO getTransporter() { return transporter; }
    public void setTransporter(TransporterDTO transporter) { this.transporter = transporter; }
    public Integer getScore() { return score; }
    public void setScore(Integer score) { this.score = score; }
    public List<String> getReasonCodes() { return reasonCodes; }
    public void setReasonCodes(List<String> reasonCodes) { this.reasonCodes = reasonCodes; }
    public Integer getUsageCount() { return usageCount; }
    public void setUsageCount(Integer usageCount) { this.usageCount = usageCount; }
    public Integer getCompletedCount() { return completedCount; }
    public void setCompletedCount(Integer completedCount) { this.completedCount = completedCount; }
    public LocalDateTime getLastUsedAt() { return lastUsedAt; }
    public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }
    public TripDTO getMatchedTrip() { return matchedTrip; }
    public void setMatchedTrip(TripDTO matchedTrip) { this.matchedTrip = matchedTrip; }
}