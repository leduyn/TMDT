package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "address_aliases", indexes = {
    @Index(name = "idx_alias_name", columnList = "alias")
})
@SQLDelete(sql = "UPDATE address_aliases SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class AddressAlias extends BaseRegionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String alias;

    @Column(name = "canonical_name", nullable = false)
    private String canonicalName;

    @Column(name = "entity_type", nullable = false)
    private String entityType; // PROVINCE/DISTRICT/WARD

    @Column(name = "entity_code")
    private Long entityCode;

    public AddressAlias() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }

    public String getCanonicalName() { return canonicalName; }
    public void setCanonicalName(String canonicalName) { this.canonicalName = canonicalName; }

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public Long getEntityCode() { return entityCode; }
    public void setEntityCode(Long entityCode) { this.entityCode = entityCode; }
}
