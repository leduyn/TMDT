package com.anhtin.tmdt.backend.modules.banner.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "banner_audience_rules")
public class BannerAudienceRule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "banner_id", nullable = false, unique = true)
    @JsonIgnore
    private Banner banner;

    @Column(length = 500)
    private String roles; // e.g. "AGENCY,AGENCY_STAFF,CUSTOMER,COMPANY"

    @Column(name = "agency_types", length = 200)
    private String agencyTypes; // e.g. "WHOLESALE,RETAIL"

    @Column(name = "rank_levels", length = 500)
    private String rankLevels; // e.g. "BRONZE,SILVER,GOLD,DIAMOND"

    @Column(name = "customer_group_ids", length = 500)
    private String customerGroupIds; // e.g. "1,2,3"

    @Column(length = 1000)
    private String provinces; // e.g. "Hồ Chí Minh,Hà Nội"

    @Column(name = "agency_statuses", length = 300)
    private String agencyStatuses; // e.g. "ACTIVE,PENDING"

    @Column(name = "customer_statuses", length = 300)
    private String customerStatuses; // e.g. "ACTIVE,PENDING"

    @Column(name = "has_hmn")
    private Boolean hasHmn;

    @Column(name = "min_hmn_amount")
    private Double minHmnAmount;

    @Column(name = "included_user_ids", length = 1000)
    private String includedUserIds;

    @Column(name = "excluded_user_ids", length = 1000)
    private String excludedUserIds;

    @Column(name = "included_agency_ids", length = 1000)
    private String includedAgencyIds;

    @Column(name = "excluded_agency_ids", length = 1000)
    private String excludedAgencyIds;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Banner getBanner() { return banner; }
    public void setBanner(Banner banner) { this.banner = banner; }

    public String getRoles() { return roles; }
    public void setRoles(String roles) { this.roles = roles; }

    public String getAgencyTypes() { return agencyTypes; }
    public void setAgencyTypes(String agencyTypes) { this.agencyTypes = agencyTypes; }

    public String getRankLevels() { return rankLevels; }
    public void setRankLevels(String rankLevels) { this.rankLevels = rankLevels; }

    public String getCustomerGroupIds() { return customerGroupIds; }
    public void setCustomerGroupIds(String customerGroupIds) { this.customerGroupIds = customerGroupIds; }

    public String getProvinces() { return provinces; }
    public void setProvinces(String provinces) { this.provinces = provinces; }

    public String getAgencyStatuses() { return agencyStatuses; }
    public void setAgencyStatuses(String agencyStatuses) { this.agencyStatuses = agencyStatuses; }

    public String getCustomerStatuses() { return customerStatuses; }
    public void setCustomerStatuses(String customerStatuses) { this.customerStatuses = customerStatuses; }

    public Boolean getHasHmn() { return hasHmn; }
    public void setHasHmn(Boolean hasHmn) { this.hasHmn = hasHmn; }

    public Double getMinHmnAmount() { return minHmnAmount; }
    public void setMinHmnAmount(Double minHmnAmount) { this.minHmnAmount = minHmnAmount; }

    public String getIncludedUserIds() { return includedUserIds; }
    public void setIncludedUserIds(String includedUserIds) { this.includedUserIds = includedUserIds; }

    public String getExcludedUserIds() { return excludedUserIds; }
    public void setExcludedUserIds(String excludedUserIds) { this.excludedUserIds = excludedUserIds; }

    public String getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(String includedAgencyIds) { this.includedAgencyIds = includedAgencyIds; }

    public String getExcludedAgencyIds() { return excludedAgencyIds; }
    public void setExcludedAgencyIds(String excludedAgencyIds) { this.excludedAgencyIds = excludedAgencyIds; }
}

