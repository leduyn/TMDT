package com.anhtin.tmdt.backend.modules.transporter.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "transporter_selection_logs")
public class TransporterSelectionLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id")
    private Long orderId;

    @Column(name = "customer_id")
    private Long customerId;

    @Column(name = "transporter_id")
    private Long transporterId;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", length = 20)
    private TransporterSelectionAction action;

    @Column(name = "previous_transporter_id")
    private Long previousTransporterId;

    @Column(name = "by_user_id")
    private Long byUserId;

    @Column(name = "source", length = 20)
    private String source;

    @Column(name = "detail", length = 255)
    private String detail;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public TransporterSelectionLog() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public Long getCustomerId() { return customerId; }
    public void setCustomerId(Long customerId) { this.customerId = customerId; }
    public Long getTransporterId() { return transporterId; }
    public void setTransporterId(Long transporterId) { this.transporterId = transporterId; }
    public TransporterSelectionAction getAction() { return action; }
    public void setAction(TransporterSelectionAction action) { this.action = action; }
    public Long getPreviousTransporterId() { return previousTransporterId; }
    public void setPreviousTransporterId(Long previousTransporterId) { this.previousTransporterId = previousTransporterId; }
    public Long getByUserId() { return byUserId; }
    public void setByUserId(Long byUserId) { this.byUserId = byUserId; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getDetail() { return detail; }
    public void setDetail(String detail) { this.detail = detail; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}