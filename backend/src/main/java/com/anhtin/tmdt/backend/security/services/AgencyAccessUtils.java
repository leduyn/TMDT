package com.anhtin.tmdt.backend.security.services;

import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import org.springframework.security.core.Authentication;

import java.util.List;

public class AgencyAccessUtils {

    private AgencyAccessUtils() {}

    public static boolean isStaff(Authentication auth) {
        return auth != null && auth.getPrincipal() instanceof AgencyStaffUserDetails;
    }

    public static Long resolveAgencyId(Authentication auth) {
        if (auth == null) return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyUserDetails) {
            return ((AgencyUserDetails) principal).getId();
        } else if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).getAgencyId();
        }
        return null;
    }

    public static boolean canCreateOrder(Authentication auth) {
        if (auth == null) return true;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).isCanCreateOrder();
        }
        return true;
    }

    public static boolean canViewPrices(Authentication auth) {
        if (auth == null) return true;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).isCanViewPrices();
        }
        return true;
    }

    public static boolean canViewPromotions(Authentication auth) {
        if (auth == null) return true;
        Object principal = auth.getPrincipal();
        if (principal instanceof AgencyStaffUserDetails) {
            return ((AgencyStaffUserDetails) principal).isCanViewPromotions();
        }
        return true;
    }

    public static void maskProductPrices(ProductDTO dto) {
        dto.setBasePrice(null);
        dto.setDropshipPrice(null);
        dto.setAppliedPrice(null);
        dto.setOldAppliedPrice(null);
        dto.setPriceChangeRatio(null);
        dto.setShowDiscount(false);
    }

    public static void maskProductPrices(List<ProductDTO> dtos) {
        if (dtos == null) return;
        for (ProductDTO dto : dtos) {
            maskProductPrices(dto);
        }
    }
}
