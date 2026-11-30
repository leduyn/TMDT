package com.anhtin.tmdt.backend.modules.banner.dto;

import java.util.ArrayList;
import java.util.List;

public class BannerAudienceRuleDTO {
    private List<String> roles = new ArrayList<>();
    private List<String> agencyTypes = new ArrayList<>();
    private List<String> rankLevels = new ArrayList<>();
    private List<Long> customerGroupIds = new ArrayList<>();
    private List<String> provinces = new ArrayList<>();
    private List<String> agencyStatuses = new ArrayList<>();
    private List<String> customerStatuses = new ArrayList<>();
    private Boolean hasHmn;
    private Double minHmnAmount;
    private List<Long> includedUserIds = new ArrayList<>();
    private List<Long> excludedUserIds = new ArrayList<>();
    private List<Long> includedAgencyIds = new ArrayList<>();
    private List<Long> excludedAgencyIds = new ArrayList<>();

    public List<String> getRoles() { return roles; }
    public void setRoles(List<String> roles) { this.roles = roles; }

    public List<String> getAgencyTypes() { return agencyTypes; }
    public void setAgencyTypes(List<String> agencyTypes) { this.agencyTypes = agencyTypes; }

    public List<String> getRankLevels() { return rankLevels; }
    public void setRankLevels(List<String> rankLevels) { this.rankLevels = rankLevels; }

    public List<Long> getCustomerGroupIds() { return customerGroupIds; }
    public void setCustomerGroupIds(List<Long> customerGroupIds) { this.customerGroupIds = customerGroupIds; }

    public List<String> getProvinces() { return provinces; }
    public void setProvinces(List<String> provinces) { this.provinces = provinces; }

    public List<String> getAgencyStatuses() { return agencyStatuses; }
    public void setAgencyStatuses(List<String> agencyStatuses) { this.agencyStatuses = agencyStatuses; }

    public List<String> getCustomerStatuses() { return customerStatuses; }
    public void setCustomerStatuses(List<String> customerStatuses) { this.customerStatuses = customerStatuses; }

    public Boolean getHasHmn() { return hasHmn; }
    public void setHasHmn(Boolean hasHmn) { this.hasHmn = hasHmn; }

    public Double getMinHmnAmount() { return minHmnAmount; }
    public void setMinHmnAmount(Double minHmnAmount) { this.minHmnAmount = minHmnAmount; }

    public List<Long> getIncludedUserIds() { return includedUserIds; }
    public void setIncludedUserIds(List<Long> includedUserIds) { this.includedUserIds = includedUserIds; }

    public List<Long> getExcludedUserIds() { return excludedUserIds; }
    public void setExcludedUserIds(List<Long> excludedUserIds) { this.excludedUserIds = excludedUserIds; }

    public List<Long> getIncludedAgencyIds() { return includedAgencyIds; }
    public void setIncludedAgencyIds(List<Long> includedAgencyIds) { this.includedAgencyIds = includedAgencyIds; }

    public List<Long> getExcludedAgencyIds() { return excludedAgencyIds; }
    public void setExcludedAgencyIds(List<Long> excludedAgencyIds) { this.excludedAgencyIds = excludedAgencyIds; }
}

