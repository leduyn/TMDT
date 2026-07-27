package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "ward_mappings", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"legacy_ward_id", "current_ward_id"})
})
@SQLDelete(sql = "UPDATE ward_mappings SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class WardMapping extends BaseRegionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "legacy_ward_id", nullable = false)
    private LegacyWard legacyWard;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "current_ward_id", nullable = false)
    private CurrentWard currentWard;

    public WardMapping() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LegacyWard getLegacyWard() { return legacyWard; }
    public void setLegacyWard(LegacyWard legacyWard) { this.legacyWard = legacyWard; }

    public CurrentWard getCurrentWard() { return currentWard; }
    public void setCurrentWard(CurrentWard currentWard) { this.currentWard = currentWard; }
}
