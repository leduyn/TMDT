package com.anhtin.tmdt.backend.modules.region.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

@Entity
@Table(name = "legacy_provinces", indexes = {
    @Index(name = "idx_leg_prov_code", columnList = "code"),
    @Index(name = "idx_leg_prov_codename", columnList = "codename"),
    @Index(name = "idx_leg_prov_name_search", columnList = "name_search")
})
@SQLDelete(sql = "UPDATE legacy_provinces SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
public class LegacyProvince extends BaseRegionEntity {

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

    @Column(name = "phone_code")
    private Integer phoneCode;

    @Column(name = "name_search")
    private String nameSearch;

    @Column(name = "legacy_code")
    private Long legacyCode;

    public LegacyProvince() {}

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

    public Integer getPhoneCode() { return phoneCode; }
    public void setPhoneCode(Integer phoneCode) { this.phoneCode = phoneCode; }

    public String getNameSearch() { return nameSearch; }
    public void setNameSearch(String nameSearch) { this.nameSearch = nameSearch; }

    public Long getLegacyCode() { return legacyCode; }
    public void setLegacyCode(Long legacyCode) { this.legacyCode = legacyCode; }
}
