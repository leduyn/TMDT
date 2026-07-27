package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "legacy_wards", indexes = {
    @Index(name = "idx_leg_ward_code", columnList = "code"),
    @Index(name = "idx_leg_ward_codename", columnList = "codename"),
    @Index(name = "idx_leg_ward_name_search", columnList = "name_search"),
    @Index(name = "idx_leg_ward_district_id", columnList = "district_id")
})
@SQLDelete(sql = "UPDATE legacy_wards SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class LegacyWard extends BaseRegionEntity {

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

    @Column(name = "short_codename")
    private String shortCodename;

    @Column(name = "name_search")
    private String nameSearch;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "district_id", nullable = false)
    private LegacyDistrict district;

    public LegacyWard() {}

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

    public String getShortCodename() { return shortCodename; }
    public void setShortCodename(String shortCodename) { this.shortCodename = shortCodename; }

    public String getNameSearch() { return nameSearch; }
    public void setNameSearch(String nameSearch) { this.nameSearch = nameSearch; }

    public LegacyDistrict getDistrict() { return district; }
    public void setDistrict(LegacyDistrict district) { this.district = district; }
}
