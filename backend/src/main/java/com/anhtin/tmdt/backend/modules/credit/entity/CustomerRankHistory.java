package com.anhtin.tmdt.backend.modules.credit.entity;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "customer_rank_histories")
@NoArgsConstructor
@AllArgsConstructor
public class CustomerRankHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agency_id", nullable = false)
    private Agency agency;

    @Column(name = "agency_code", length = 100)
    private String agencyCode;

    @Column(name = "agency_name")
    private String agencyName;

    @Column(name = "old_rank", length = 50)
    private String oldRank;

    @Column(name = "new_rank", nullable = false, length = 50)
    private String newRank;

    @Column(name = "revenue_evaluated", nullable = false)
    private Double revenueEvaluated = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private RankChangeSource source = RankChangeSource.REACH_REVENUE;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(name = "changed_at")
    private LocalDateTime changedAt = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (changedAt == null) changedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    public String getAgencyCode() { return agencyCode; }
    public void setAgencyCode(String agencyCode) { this.agencyCode = agencyCode; }
    public String getAgencyName() { return agencyName; }
    public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
    public String getOldRank() { return oldRank; }
    public void setOldRank(String oldRank) { this.oldRank = oldRank; }
    public String getNewRank() { return newRank; }
    public void setNewRank(String newRank) { this.newRank = newRank; }
    public Double getRevenueEvaluated() { return revenueEvaluated; }
    public void setRevenueEvaluated(Double revenueEvaluated) { this.revenueEvaluated = revenueEvaluated; }
    public RankChangeSource getSource() { return source; }
    public void setSource(RankChangeSource source) { this.source = source; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public LocalDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(LocalDateTime changedAt) { this.changedAt = changedAt; }
}

