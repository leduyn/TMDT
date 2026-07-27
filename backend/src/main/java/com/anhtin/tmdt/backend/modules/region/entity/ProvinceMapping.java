package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "province_mappings", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"legacy_province_id", "current_province_id"})
})
@SQLDelete(sql = "UPDATE province_mappings SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class ProvinceMapping extends BaseRegionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "legacy_province_id", nullable = false)
    private LegacyProvince legacyProvince;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "current_province_id", nullable = false)
    private CurrentProvince currentProvince;

    public ProvinceMapping() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LegacyProvince getLegacyProvince() { return legacyProvince; }
    public void setLegacyProvince(LegacyProvince legacyProvince) { this.legacyProvince = legacyProvince; }

    public CurrentProvince getCurrentProvince() { return currentProvince; }
    public void setCurrentProvince(CurrentProvince currentProvince) { this.currentProvince = currentProvince; }
}
