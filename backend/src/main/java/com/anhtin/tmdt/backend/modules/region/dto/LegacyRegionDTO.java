package com.anhtin.tmdt.backend.modules.region.dto;

public class LegacyRegionDTO {
    private Long id;
    private Long code;
    private String name;
    private String codename;
    private String divisionType;
    private String nameSearch;
    private Long legacyCode;

    public LegacyRegionDTO() {}

    public LegacyRegionDTO(Long id, Long code, String name, String codename, String divisionType, String nameSearch, Long legacyCode) {
        this.id = id;
        this.code = code;
        this.name = name;
        this.codename = codename;
        this.divisionType = divisionType;
        this.nameSearch = nameSearch;
        this.legacyCode = legacyCode;
    }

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

    public Long getLegacyCode() { return legacyCode; }
    public void setLegacyCode(Long legacyCode) { this.legacyCode = legacyCode; }
}
