package com.anhtin.tmdt.backend.modules.credit.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDateTime;

@Entity
@Table(name = "credit_policy_configs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreditPolicyConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "policy_key", nullable = false, unique = true, length = 50)
    private String policyKey;

    @Column(name = "policy_name", nullable = false)
    private String policyName;

    @Column(name = "daily_overdue_interest_rate", nullable = false)
    private Double dailyOverdueInterestRate = 0.0004;

    @Column(name = "grace_period_days", nullable = false)
    private Integer gracePeriodDays = 2;

    @Column(name = "default_debt_term_days", nullable = false)
    private Integer defaultDebtTermDays = 30;

    @Column(name = "pending_order_hold_timeout_hours", nullable = false)
    private Integer pendingOrderHoldTimeoutHours = 2;

    @Column(name = "acoin_conversion_rate", nullable = false)
    private Double acoinConversionRate = 100000.0;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "updated_by", length = 100)
    private String updatedBy;

    @PrePersist
    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
