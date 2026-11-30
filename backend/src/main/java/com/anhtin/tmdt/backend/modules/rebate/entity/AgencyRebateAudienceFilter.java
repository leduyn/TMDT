package com.anhtin.tmdt.backend.modules.rebate.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "agency_rebate_audience_filters")
public class AgencyRebateAudienceFilter {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false, unique = true)
    private AgencyRebateProgram program;

    @Column(name = "agency_types", length = 255)
    private String agencyTypes = "ALL"; // ALL, WHOLESALE, RETAIL

    @Column(name = "rank_levels", length = 500)
    private String rankLevels = "ALL"; // ALL, BRONZE, SILVER, GOLD, PLATINUM, DIAMOND

    @Column(columnDefinition = "TEXT")
    private String provinces = "ALL"; // ALL hoặc danh sách các tỉnh phân cách bởi dấu phẩy

    @Column(name = "specific_agency_ids", columnDefinition = "TEXT")
    private String specificAgencyIds; // Whitelist ID đại lý

    @Column(name = "excluded_agency_ids", columnDefinition = "TEXT")
    private String excludedAgencyIds; // Blacklist ID đại lý

    public AgencyRebateAudienceFilter() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public AgencyRebateProgram getProgram() { return program; }
    public void setProgram(AgencyRebateProgram program) { this.program = program; }

    public String getAgencyTypes() { return agencyTypes; }
    public void setAgencyTypes(String agencyTypes) { this.agencyTypes = agencyTypes; }

    public String getRankLevels() { return rankLevels; }
    public void setRankLevels(String rankLevels) { this.rankLevels = rankLevels; }

    public String getProvinces() { return provinces; }
    public void setProvinces(String provinces) { this.provinces = provinces; }

    public String getSpecificAgencyIds() { return specificAgencyIds; }
    public void setSpecificAgencyIds(String specificAgencyIds) { this.specificAgencyIds = specificAgencyIds; }

    public String getExcludedAgencyIds() { return excludedAgencyIds; }
    public void setExcludedAgencyIds(String excludedAgencyIds) { this.excludedAgencyIds = excludedAgencyIds; }
}
