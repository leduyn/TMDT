package com.anhtin.tmdt.backend.security.services;

import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.Collections;
import java.util.Objects;

public class AgencyStaffUserDetails implements UserDetails {
    private static final long serialVersionUID = 1L;

    private Long id;
    private Long agencyId;
    private String fullName;
    private String phone;
    private boolean canCreateOrder;
    private boolean canViewPrices;
    private boolean canViewPromotions;
    @JsonIgnore
    private String password;
    private boolean enabled;
    private Collection<? extends GrantedAuthority> authorities;

    public AgencyStaffUserDetails(Long id, Long agencyId, String fullName, String phone,
                                  boolean canCreateOrder, boolean canViewPrices, boolean canViewPromotions,
                                  String password, boolean enabled,
                                  Collection<? extends GrantedAuthority> authorities) {
        this.id = id;
        this.agencyId = agencyId;
        this.fullName = fullName;
        this.phone = phone;
        this.canCreateOrder = canCreateOrder;
        this.canViewPrices = canViewPrices;
        this.canViewPromotions = canViewPromotions;
        this.password = password;
        this.enabled = enabled;
        this.authorities = authorities;
    }

    public static AgencyStaffUserDetails build(AgencyStaff staff) {
        GrantedAuthority authority = new SimpleGrantedAuthority("ROLE_AGENCY");
        return new AgencyStaffUserDetails(
                staff.getId(),
                staff.getAgency().getId(),
                staff.getFullName(),
                staff.getPhone(),
                staff.isCanCreateOrder(),
                staff.isCanViewPrices(),
                staff.isCanViewPromotions(),
                staff.getPassword(),
                staff.isActive(),
                Collections.singletonList(authority));
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }

    @Override
    public boolean isAccountNonExpired() { return true; }

    @Override
    public boolean isAccountNonLocked() { return true; }

    @Override
    public boolean isCredentialsNonExpired() { return true; }

    @Override
    public boolean isEnabled() { return enabled; }

    public Long getId() { return id; }
    public Long getAgencyId() { return agencyId; }
    public String getFullName() { return fullName; }
    public String getPhone() { return phone; }
    public boolean isCanCreateOrder() { return canCreateOrder; }
    public boolean isCanViewPrices() { return canViewPrices; }
    public boolean isCanViewPromotions() { return canViewPromotions; }
    @Override public String getUsername() { return phone; }
    @Override public String getPassword() { return password; }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        AgencyStaffUserDetails that = (AgencyStaffUserDetails) o;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
