package com.anhtin.tmdt.backend.modules.product.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "product_favorites",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_product_favorite_principal",
            columnNames = {"product_id", "principal_type", "principal_id"}
        )
    },
    indexes = {
        @Index(name = "idx_product_fav_principal", columnList = "principal_type, principal_id, created_at")
    }
)
public class ProductFavorite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "principal_type", nullable = false, length = 30)
    private String principalType; // USER, AGENCY, AGENCY_STAFF

    @Column(name = "principal_id", nullable = false)
    private Long principalId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }

    public String getPrincipalType() { return principalType; }
    public void setPrincipalType(String principalType) { this.principalType = principalType; }

    public Long getPrincipalId() { return principalId; }
    public void setPrincipalId(Long principalId) { this.principalId = principalId; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
