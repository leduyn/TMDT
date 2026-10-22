package com.anhtin.tmdt.backend.modules.transporter.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "customer_transporter_usages",
        uniqueConstraints = @UniqueConstraint(name = "uk_customer_transporter_creator",
                columnNames = {"customer_id", "transporter_id", "created_by_id"}))
public class CustomerTransporterUsage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "transporter_id", nullable = false)
    private Long transporterId;

    @Column(name = "created_by_id")
    private Long createdById;

    @Column(name = "usage_count", nullable = false)
    private Integer usageCount = 1;

    @Column(name = "completed_count", nullable = false)
    private Integer completedCount = 0;

    @Column(name = "last_used_at")
    private LocalDateTime lastUsedAt = LocalDateTime.now();

    public CustomerTransporterUsage() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public Long getCreatedById() { return createdById; }
    public void setCreatedById(Long createdById) { this.createdById = createdById; }
    public Integer getUsageCount() { return usageCount; }
    public void setUsageCount(Integer usageCount) { this.usageCount = usageCount; }
    public Integer getCompletedCount() { return completedCount; }
    public void setCompletedCount(Integer completedCount) { this.completedCount = completedCount; }
    public LocalDateTime getLastUsedAt() { return lastUsedAt; }
    public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }
}