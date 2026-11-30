package com.anhtin.tmdt.backend.modules.user.dto;

import lombok.Getter;
import lombok.Setter;
import java.util.List;

@Getter
@Setter
public class JwtResponse {
    private String token;
    private String type = "Bearer";
    private Long id;
    private String username;
    private String email;
    private List<String> roles;
    private Long agencyId;
    private String shippingAddress;
    private String phone;
    private String name;
    private String code;
    private String agencyStatus;
    private String agencyType;
    private String avatarUrl;
    private Boolean staff = false;
    private Boolean canCreateOrder = null;
    private Boolean canViewPrices = null;
    private Boolean canViewPromotions = null;

    public JwtResponse(String accessToken, Long id, String username, String email, List<String> roles, Long agencyId, String shippingAddress, String avatarUrl) {
        this.token = accessToken;
        this.id = id;
        this.username = username;
        this.email = email != null ? email : "";
        this.roles = roles;
        this.agencyId = agencyId;
        this.shippingAddress = shippingAddress != null ? shippingAddress : "";
        this.avatarUrl = avatarUrl;
    }

    public JwtResponse(String accessToken, Long id, String phone, String email, String name, String code, List<String> roles, Long agencyId, String shippingAddress, String agencyStatus, String agencyType, String avatarUrl) {
        this.token = accessToken;
        this.id = id;
        this.username = phone;
        this.phone = phone;
        this.email = email != null ? email : "";
        this.name = name;
        this.code = code;
        this.roles = roles;
        this.agencyId = agencyId;
        this.shippingAddress = shippingAddress != null ? shippingAddress : "";
        this.agencyStatus = agencyStatus;
        this.agencyType = agencyType;
        this.avatarUrl = avatarUrl;
    }

    public JwtResponse(String accessToken, Long id, String phone, String email, String name, String code, List<String> roles, Long agencyId, String agencyStatus, String agencyType, String avatarUrl) {
        this(accessToken, id, phone, email, name, code, roles, agencyId, "", agencyStatus, agencyType, avatarUrl);
    }

    public JwtResponse(String accessToken, Long id, String phone, String name, String code, List<String> roles, Long agencyId, String agencyStatus, String agencyType, String avatarUrl) {
        this(accessToken, id, phone, "", name, code, roles, agencyId, "", agencyStatus, agencyType, avatarUrl);
    }

    public JwtResponse(String accessToken, Long id, String phone, String email, String name, String code, List<String> roles, Long agencyId, String agencyStatus, String agencyType, String avatarUrl,
                       boolean canCreateOrder, boolean canViewPrices, boolean canViewPromotions) {
        this(accessToken, id, phone, email, name, code, roles, agencyId, "", agencyStatus, agencyType, avatarUrl);
        this.staff = true;
        this.canCreateOrder = canCreateOrder;
        this.canViewPrices = canViewPrices;
        this.canViewPromotions = canViewPromotions;
    }

    public JwtResponse(String accessToken, Long id, String phone, String name, String code, List<String> roles, Long agencyId, String agencyStatus, String agencyType, String avatarUrl,
                       boolean canCreateOrder, boolean canViewPrices, boolean canViewPromotions) {
        this(accessToken, id, phone, "", name, code, roles, agencyId, agencyStatus, agencyType, avatarUrl, canCreateOrder, canViewPrices, canViewPromotions);
    }
}
