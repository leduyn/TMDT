package com.anhtin.tmdt.backend.modules.loyalty.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@Entity
@Table(name = "customer_certificates")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class CustomerCertificate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Agency agency;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String reason;

    @Column(name = "earned_at")
    private LocalDateTime earnedAt = LocalDateTime.now();

    public CustomerCertificate() {}

    public CustomerCertificate(Agency agency, String title, String reason) {
        this.agency = agency;
        this.title = title;
        this.reason = reason;
        this.earnedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    public Agency getCustomer() { return agency; }
    public void setCustomer(Agency agency) { this.agency = agency; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public LocalDateTime getEarnedAt() { return earnedAt; }
    public void setEarnedAt(LocalDateTime earnedAt) { this.earnedAt = earnedAt; }
}
