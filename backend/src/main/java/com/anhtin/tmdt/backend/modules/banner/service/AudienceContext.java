package com.anhtin.tmdt.backend.modules.banner.service;

public class AudienceContext {
    private boolean authenticated;
    private String principalType; // USER, AGENCY, AGENCY_STAFF, GUEST
    private Long principalId;
    private Long userId;
    private Long agencyId;
    private String role; // COMPANY, AGENCY, AGENCY_STAFF, CUSTOMER
    private String agencyType; // WHOLESALE, RETAIL
    private String agencyStatus; // ACTIVE, PENDING, ...
    private String rankLevel;
    private String province;
    private Boolean hasHmn;
    private Double hmnAmount;
    private Long customerGroupId;
    private String customerStatus;

    public static AudienceContext guest() {
        AudienceContext ctx = new AudienceContext();
        ctx.setAuthenticated(false);
        ctx.setPrincipalType("GUEST");
        return ctx;
    }

    public boolean isAuthenticated() { return authenticated; }
    public void setAuthenticated(boolean authenticated) { this.authenticated = authenticated; }

    public String getPrincipalType() { return principalType; }
    public void setPrincipalType(String principalType) { this.principalType = principalType; }

    public Long getPrincipalId() { return principalId; }
    public void setPrincipalId(Long principalId) { this.principalId = principalId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getAgencyType() { return agencyType; }
    public void setAgencyType(String agencyType) { this.agencyType = agencyType; }

    public String getAgencyStatus() { return agencyStatus; }
    public void setAgencyStatus(String agencyStatus) { this.agencyStatus = agencyStatus; }

    public String getRankLevel() { return rankLevel; }
    public void setRankLevel(String rankLevel) { this.rankLevel = rankLevel; }

    public String getProvince() { return province; }
    public void setProvince(String province) { this.province = province; }

    public Boolean getHasHmn() { return hasHmn; }
    public void setHasHmn(Boolean hasHmn) { this.hasHmn = hasHmn; }

    public Double getHmnAmount() { return hmnAmount; }
    public void setHmnAmount(Double hmnAmount) { this.hmnAmount = hmnAmount; }

    public Long getCustomerGroupId() { return customerGroupId; }
    public void setCustomerGroupId(Long customerGroupId) { this.customerGroupId = customerGroupId; }

    public String getCustomerStatus() { return customerStatus; }
    public void setCustomerStatus(String customerStatus) { this.customerStatus = customerStatus; }
}

