package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "legacy_districts", indexes = {
    @Index(name = "idx_leg_dist_code", columnList = "code"),
    @Index(name = "idx_leg_dist_codename", columnList = "codename"),
    @Index(name = "idx_leg_dist_name_search", columnList = "name_search"),
    @Index(name = "idx_leg_dist_province_id", columnList = "province_id")
})
@SQLDelete(sql = "UPDATE legacy_districts SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class LegacyDistrict extends BaseRegionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private Long code;

    @Column(nullable = false)
    private String name;

    private String codename;

    @Column(name = "division_type")
    private String divisionType;

    @Column(name = "name_search")
    private String nameSearch;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "province_id", nullable = false)
    private LegacyProvince province;

    public LegacyDistrict() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getCode() { return code; }
    public void setCode(Long code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCodename() { return codename; }
    public void setCodename(String codename) { this.codename = codename; }

    public String getDivisionType() { return divisionType; }
    public void setDivisionType(String divisionType) { this.divisionType = divisionType; }

    public String getNameSearch() { return nameSearch; }
    public void setNameSearch(String nameSearch) { this.nameSearch = nameSearch; }

    public LegacyProvince getProvince() { return province; }
    public void setProvince(LegacyProvince province) { this.province = province; }
}
