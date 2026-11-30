package com.anhtin.tmdt.backend.modules.visibility.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyAddressMapping;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyRanking;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyAddressMappingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.region.entity.Address;
import com.anhtin.tmdt.backend.modules.region.entity.BusinessRegion;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince;
import com.anhtin.tmdt.backend.modules.region.entity.Province;
import com.anhtin.tmdt.backend.modules.region.entity.ProvinceMapping;
import com.anhtin.tmdt.backend.modules.region.entity.Ward;
import com.anhtin.tmdt.backend.modules.region.repository.BusinessRegionRepository;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceMappingRepository;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceRepository;
import com.anhtin.tmdt.backend.modules.region.repository.WardRepository;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
@SuppressWarnings("null")
public class ProductVisibilityContextResolver {

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyRankingRepository agencyRankingRepository;

    @Autowired
    private AgencyAddressMappingRepository agencyAddressMappingRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private LegacyProvinceRepository legacyProvinceRepository;

    @Autowired
    private ProvinceRepository provinceRepository;

    @Autowired
    private ProvinceMappingRepository provinceMappingRepository;

    @Autowired
    private BusinessRegionRepository businessRegionRepository;

    public ProductVisibilityContext resolve(Authentication authentication, Long overrideAgencyId, Long overrideCustomerId) {
        return resolve(authentication, overrideAgencyId, overrideCustomerId, "WEB");
    }

    public ProductVisibilityContext resolve(Authentication authentication, Long overrideAgencyId, Long overrideCustomerId, String channel) {
        ProductVisibilityContext ctx = new ProductVisibilityContext();
        ctx.setChannel(channel != null && !channel.isBlank() ? channel.trim().toUpperCase() : "WEB");

        boolean isAdminOrCompany = false;
        if (authentication != null && authentication.isAuthenticated() && !(authentication instanceof AnonymousAuthenticationToken)) {
            isAdminOrCompany = authentication.getAuthorities().stream()
                    .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_COMPANY".equals(a.getAuthority()));
        }

        // Admin/Company without explicit viewer override sees all products in management portal
        if (isAdminOrCompany && overrideAgencyId == null && overrideCustomerId == null) {
            ctx.setBypassVisibility(true);
            return ctx;
        }

        if (overrideAgencyId != null) {
            ctx.setAgencyId(overrideAgencyId);
        }
        if (overrideCustomerId != null) {
            ctx.setCustomerId(overrideCustomerId);
        }

        if (overrideAgencyId == null && overrideCustomerId == null
                && authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {
            Object principal = authentication.getPrincipal();
            if (principal instanceof AgencyUserDetails agencyDetails) {
                ctx.setAgencyId(agencyDetails.getId());
            } else if (principal instanceof AgencyStaffUserDetails staffDetails) {
                ctx.setAgencyId(staffDetails.getAgencyId());
            } else if (principal instanceof UserDetailsImpl userDetails) {
                ctx.setUserId(userDetails.getId());
                ctx.setAgencyId(userDetails.getAgencyId());
                userRepository.findById(userDetails.getId()).ifPresent(u -> {
                    if (u.getCustomerGroup() != null) {
                        ctx.setCustomerGroupId(u.getCustomerGroup().getId());
                    }
                });
                customerRepository.findByUserId(userDetails.getId()).ifPresent(c -> {
                    ctx.setCustomerId(c.getId());
                    if (ctx.getAgencyId() == null && c.getAgencyId() != null) {
                        ctx.setAgencyId(c.getAgencyId());
                    }
                });
            }
        }

        if (ctx.getCustomerId() != null && ctx.getAgencyId() == null) {
            customerRepository.findById(ctx.getCustomerId()).ifPresent(c -> {
                if (c.getAgencyId() != null) {
                    ctx.setAgencyId(c.getAgencyId());
                }
                if (c.getUserId() != null && ctx.getUserId() == null) {
                    ctx.setUserId(c.getUserId());
                    userRepository.findById(c.getUserId()).ifPresent(u -> {
                        if (u.getCustomerGroup() != null) {
                            ctx.setCustomerGroupId(u.getCustomerGroup().getId());
                        }
                    });
                }
            });
        }

        if (ctx.getAgencyId() != null) {
            agencyRepository.findById(ctx.getAgencyId()).ifPresent(agency -> enrichWithAgency(ctx, agency));
        }

        return ctx;
    }

    private void enrichWithAgency(ProductVisibilityContext ctx, Agency agency) {
        ctx.setCustomerChannel(agency.getType() != null ? agency.getType().name() : "RETAIL");

        agencyRankingRepository.findFirstByAgencyIdOrderByYearDescMonthDesc(agency.getId())
                .map(AgencyRanking::getRankLevel)
                .ifPresent(ctx::setRankLevel);

        List<AgencyAddressMapping> mappings = agencyAddressMappingRepository
                .findByAgencyIdOrderByIsDefaultDescCreatedAtDesc(agency.getId());
        if (!mappings.isEmpty() && mappings.get(0).getAddress() != null) {
            Address addr = mappings.get(0).getAddress();
            if (addr.getLegacyProvinceCode() != null) {
                ctx.setLegacyProvinceCode(String.valueOf(addr.getLegacyProvinceCode()));
            }
            ctx.setLegacyProvinceName(addr.getLegacyProvinceName());
            if (addr.getProvinceCode() != null) {
                ctx.setCurrentProvinceCode(String.valueOf(addr.getProvinceCode()));
            }
            ctx.setCurrentProvinceName(addr.getProvinceName());

            if (addr.getWardCode() != null) {
                Optional<Ward> wardOpt = wardRepository.findByCode(addr.getWardCode());
                if (wardOpt.isPresent() && wardOpt.get().getRegion() != null) {
                    BusinessRegion region = wardOpt.get().getRegion();
                    ctx.setBusinessRegionId(region.getId());
                    ctx.setBusinessRegionCode(region.getCode());
                }
            }
        }

        if (ctx.getLegacyProvinceName() == null && agency.getOldProvinceName() != null) {
            ctx.setLegacyProvinceName(agency.getOldProvinceName());
        }

        // Fallback: parse province from shippingAddress / billingAddress when no address mapping or oldProvinceName exists
        if (ctx.getLegacyProvinceCode() == null && ctx.getCurrentProvinceCode() == null
                && ctx.getLegacyProvinceName() == null && ctx.getCurrentProvinceName() == null) {
            String fallbackAddr = (agency.getShippingAddress() != null && !agency.getShippingAddress().isBlank())
                    ? agency.getShippingAddress()
                    : agency.getBillingAddress();
            if (fallbackAddr != null && !fallbackAddr.isBlank()) {
                resolveProvinceFromFreeText(fallbackAddr, ctx);
            }
        }

        // Resolve legacyProvinceCode & mapped currentProvince from LegacyProvince + ProvinceMapping if still missing
        if (ctx.getLegacyProvinceCode() == null && ctx.getLegacyProvinceName() != null) {
            String target = normalizeProvince(ctx.getLegacyProvinceName());
            for (LegacyProvince lp : legacyProvinceRepository.findAll()) {
                if (normalizeProvince(lp.getName()).equals(target)) {
                    ctx.setLegacyProvinceCode(String.valueOf(lp.getCode()));
                    if (ctx.getCurrentProvinceCode() == null) {
                        List<ProvinceMapping> pmList = provinceMappingRepository.findByLegacyProvinceId(lp.getId());
                        if (!pmList.isEmpty() && pmList.get(0).getCurrentProvince() != null) {
                            ctx.setCurrentProvinceCode(String.valueOf(pmList.get(0).getCurrentProvince().getCode()));
                            ctx.setCurrentProvinceName(pmList.get(0).getCurrentProvince().getName());
                        }
                    }
                    break;
                }
            }
        }

        // Resolve currentProvinceCode from currentProvinceName if missing
        if (ctx.getCurrentProvinceCode() == null && ctx.getCurrentProvinceName() != null) {
            String target = normalizeProvince(ctx.getCurrentProvinceName());
            for (Province p : provinceRepository.findAll()) {
                if (normalizeProvince(p.getName()).equals(target)) {
                    ctx.setCurrentProvinceCode(String.valueOf(p.getCode()));
                    break;
                }
            }
        }

        // Bidirectional fallback: if currentProvinceCode is known but legacyProvinceCode is missing
        if (ctx.getCurrentProvinceCode() != null && ctx.getLegacyProvinceCode() == null) {
            try {
                Long currentCode = Long.parseLong(ctx.getCurrentProvinceCode());
                provinceRepository.findByCode(currentCode).ifPresent(curr -> {
                    if (ctx.getCurrentProvinceName() == null) {
                        ctx.setCurrentProvinceName(curr.getName());
                    }
                    LegacyProvince matched = null;
                    String currNorm = normalizeProvince(curr.getName());
                    for (LegacyProvince lp : legacyProvinceRepository.findAll()) {
                        if (currentCode.equals(lp.getCode()) || (!currNorm.isEmpty() && currNorm.equals(normalizeProvince(lp.getName())))) {
                            matched = lp;
                            break;
                        }
                    }
                    if (matched == null) {
                        List<ProvinceMapping> pmList = provinceMappingRepository.findByCurrentProvinceId(curr.getId());
                        if (!pmList.isEmpty()) {
                            matched = pmList.get(0).getLegacyProvince();
                        }
                    }
                    if (matched != null) {
                        ctx.setLegacyProvinceCode(String.valueOf(matched.getCode()));
                        if (ctx.getLegacyProvinceName() == null) {
                            ctx.setLegacyProvinceName(matched.getName());
                        }
                    }
                });
            } catch (NumberFormatException ignored) {
            }
        }

        // Bidirectional fallback: if legacyProvinceCode is known but currentProvinceCode is missing
        if (ctx.getLegacyProvinceCode() != null && ctx.getCurrentProvinceCode() == null) {
            try {
                Long legacyCode = Long.parseLong(ctx.getLegacyProvinceCode());
                for (LegacyProvince lp : legacyProvinceRepository.findAll()) {
                    if (legacyCode.equals(lp.getCode())) {
                        List<ProvinceMapping> pmList = provinceMappingRepository.findByLegacyProvinceId(lp.getId());
                        if (!pmList.isEmpty() && pmList.get(0).getCurrentProvince() != null) {
                            ctx.setCurrentProvinceCode(String.valueOf(pmList.get(0).getCurrentProvince().getCode()));
                            if (ctx.getCurrentProvinceName() == null) {
                                ctx.setCurrentProvinceName(pmList.get(0).getCurrentProvince().getName());
                            }
                        }
                        break;
                    }
                }
            } catch (NumberFormatException ignored) {
            }
        }

        // Fallback: resolve businessRegionId from province code when wards.region_id is unassigned
        if (ctx.getBusinessRegionId() == null) {
            String provinceCode = ctx.getCurrentProvinceCode() != null ? ctx.getCurrentProvinceCode() : ctx.getLegacyProvinceCode();
            String regionCode = resolveRegionCodeByProvinceCode(provinceCode);
            if (regionCode != null) {
                businessRegionRepository.findByCode(regionCode).ifPresent(region -> {
                    ctx.setBusinessRegionId(region.getId());
                    ctx.setBusinessRegionCode(region.getCode());
                });
            }
        }
    }

    private void resolveProvinceFromFreeText(String addressText, ProductVisibilityContext ctx) {
        String[] parts = addressText.split(",");
        // Check from the last segment (usually province/city) backwards, then full string
        for (int i = parts.length - 1; i >= 0; i--) {
            if (matchProvinceText(parts[i], ctx)) {
                return;
            }
        }
        matchProvinceText(addressText, ctx);
    }

    private boolean matchProvinceText(String rawSegment, ProductVisibilityContext ctx) {
        String norm = normalizeProvince(rawSegment);
        if (norm.isEmpty()) return false;

        for (Province p : provinceRepository.findAll()) {
            String pNorm = normalizeProvince(p.getName());
            if (!pNorm.isEmpty() && (norm.equals(pNorm) || norm.endsWith(pNorm) || norm.contains(pNorm))) {
                ctx.setCurrentProvinceCode(String.valueOf(p.getCode()));
                ctx.setCurrentProvinceName(p.getName());
                return true;
            }
        }
        for (LegacyProvince lp : legacyProvinceRepository.findAll()) {
            String lpNorm = normalizeProvince(lp.getName());
            if (!lpNorm.isEmpty() && (norm.equals(lpNorm) || norm.endsWith(lpNorm) || norm.contains(lpNorm))) {
                ctx.setLegacyProvinceCode(String.valueOf(lp.getCode()));
                ctx.setLegacyProvinceName(lp.getName());
                return true;
            }
        }
        return false;
    }

    private static final Set<String> MIEN_BAC_CODES = Set.of(
            "1", "01", "2", "02", "4", "04", "6", "06", "8", "08",
            "10", "11", "12", "14", "15", "17", "19", "20", "22", "24",
            "25", "26", "27", "30", "31", "33", "34", "35", "36", "37"
    );

    private static final Set<String> MIEN_TRUNG_CODES = Set.of(
            "38", "40", "42", "44", "45", "46", "48", "49", "51", "52",
            "54", "56", "58", "60", "62", "64", "66", "67", "68"
    );

    private static final Set<String> MIEN_NAM_CODES = Set.of(
            "70", "72", "74", "75", "77", "79", "80", "82", "83", "84",
            "86", "87", "89", "91", "92", "93", "94", "95", "96"
    );

    public static String resolveRegionCodeByProvinceCode(String code) {
        if (code == null || code.isBlank()) return null;
        String trimmed = code.trim();
        if (MIEN_BAC_CODES.contains(trimmed)) return "MIEN_BAC";
        if (MIEN_TRUNG_CODES.contains(trimmed)) return "MIEN_TRUNG";
        if (MIEN_NAM_CODES.contains(trimmed)) return "MIEN_NAM";
        return null;
    }

    public static String normalizeProvince(String s) {
        if (s == null) return "";
        String norm = s.trim().toLowerCase()
                .replace("thành phố ", "")
                .replace("tỉnh ", "")
                .replace("tp. ", "")
                .replace("tp.", "")
                .replace("tp ", "")
                .trim();
        if (norm.equals("hcm") || norm.equals("tphcm") || norm.equals("sai gon") || norm.equals("sài gòn")) {
            return "hồ chí minh";
        }
        if (norm.equals("hn")) {
            return "hà nội";
        }
        if (norm.equals("đn")) {
            return "đà nẵng";
        }
        if (norm.equals("ct")) {
            return "cần thơ";
        }
        if (norm.equals("hp")) {
            return "hải phòng";
        }
        return norm;
    }
}

