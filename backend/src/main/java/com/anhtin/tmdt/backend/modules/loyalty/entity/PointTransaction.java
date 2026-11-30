package com.anhtin.tmdt.backend.modules.loyalty.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Lịch sử giao dịch điểm tích lũy (Loyalty Points).
 * Ghi nhận mỗi lần khách hàng tích điểm (EARN) hoặc đối trừ điểm (REDEEM).
 */
@Entity
@Table(name = "point_transactions")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class PointTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Agency agency;

    // Số điểm (dương = tích, âm = trừ)
    private Integer points;

    @Enumerated(EnumType.STRING)
    @Column(name = "transaction_type", nullable = false)
    private PointTransactionType transactionType;

    // Đơn hàng liên quan (nếu có)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;

    private String description;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public PointTransaction() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Agency getAgency() { return agency; }
    public void setAgency(Agency agency) { this.agency = agency; }
    public Agency getCustomer() { return agency; }
    public void setCustomer(Agency agency) { this.agency = agency; }

    public Integer getPoints() { return points; }
    public void setPoints(Integer points) { this.points = points; }

    public PointTransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(PointTransactionType transactionType) { this.transactionType = transactionType; }

    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
