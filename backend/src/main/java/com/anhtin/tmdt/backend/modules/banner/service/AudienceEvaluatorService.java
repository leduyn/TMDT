package com.anhtin.tmdt.backend.modules.banner.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyRanking;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyStaffRepository;
import com.anhtin.tmdt.backend.modules.banner.dto.AudiencePreviewRequest;
import com.anhtin.tmdt.backend.modules.banner.dto.AudiencePreviewResponse;
import com.anhtin.tmdt.backend.modules.banner.dto.BannerAudienceRuleDTO;
import com.anhtin.tmdt.backend.modules.banner.entity.*;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.user.entity.User;
import com.anhtin.tmdt.backend.modules.user.repository.UserRepository;
import com.anhtin.tmdt.backend.security.services.AgencyStaffUserDetails;
import com.anhtin.tmdt.backend.security.services.AgencyUserDetails;
import com.anhtin.tmdt.backend.security.services.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class AudienceEvaluatorService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private AgencyStaffRepository agencyStaffRepository;

    @Autowired
    private AgencyRankingRepository agencyRankingRepository;

    @Autowired
    private CustomerRepository customerRepository;

    public AudienceContext resolveContext(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return AudienceContext.guest();
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof AgencyUserDetails agencyDetails) {
            AudienceContext ctx = new AudienceContext();
            ctx.setAuthenticated(true);
            ctx.setPrincipalType("AGENCY");
            ctx.setPrincipalId(agencyDetails.getId());
            ctx.setAgencyId(agencyDetails.getId());
            ctx.setRole("AGENCY");
            agencyRepository.findById(agencyDetails.getId()).ifPresent(a -> enrichWithAgency(ctx, a));
            return ctx;
        }

        if (principal instanceof AgencyStaffUserDetails staffDetails) {
            AudienceContext ctx = new AudienceContext();
            ctx.setAuthenticated(true);
            ctx.setPrincipalType("AGENCY_STAFF");
            ctx.setPrincipalId(staffDetails.getId());
            ctx.setAgencyId(staffDetails.getAgencyId());
            ctx.setRole("AGENCY_STAFF");
            if (staffDetails.getAgencyId() != null) {
                agencyRepository.findById(staffDetails.getAgencyId()).ifPresent(a -> enrichWithAgency(ctx, a));
            }
            return ctx;
        }

        if (principal instanceof UserDetailsImpl userDetails) {
            AudienceContext ctx = new AudienceContext();
            ctx.setAuthenticated(true);
            ctx.setPrincipalType("USER");
            ctx.setPrincipalId(userDetails.getId());
            ctx.setUserId(userDetails.getId());
            ctx.setAgencyId(userDetails.getAgencyId());

            userRepository.findById(userDetails.getId()).ifPresent(user -> {
                ctx.setRole(user.getRole() != null ? user.getRole().name() : null);
                if (user.getCustomerGroup() != null) {
                    ctx.setCustomerGroupId(user.getCustomerGroup().getId());
                }
            });

            customerRepository.findByUserId(userDetails.getId()).ifPresent(customer -> {
                ctx.setCustomerStatus(customer.getStatus() != null ? customer.getStatus().name() : null);
                if (ctx.getAgencyId() == null && customer.getAgencyId() != null) {
                    ctx.setAgencyId(customer.getAgencyId());
                }
            });

            if (ctx.getAgencyId() != null) {
                agencyRepository.findById(ctx.getAgencyId()).ifPresent(a -> enrichWithAgency(ctx, a));
            }
            return ctx;
        }

        return AudienceContext.guest();
    }

    private void enrichWithAgency(AudienceContext ctx, Agency agency) {
        ctx.setAgencyType(agency.getType() != null ? agency.getType().name() : null);
        ctx.setAgencyStatus(agency.getStatus() != null ? agency.getStatus().name() : null);
        ctx.setProvince(agency.getOldProvinceName());
        ctx.setHasHmn(agency.isHasHmn());
        ctx.setHmnAmount(agency.getHmnAmount());

        agencyRankingRepository.findFirstByAgencyIdOrderByYearDescMonthDesc(agency.getId())
                .map(AgencyRanking::getRankLevel)
                .ifPresent(ctx::setRankLevel);
    }

    public boolean matches(Banner banner, AudienceContext ctx) {
        BannerAudienceMode mode = banner.getAudienceMode() != null
                ? banner.getAudienceMode()
                : BannerAudienceMode.ALL;
        BannerMatchMode matchMode = banner.getConditionMatchMode() != null
                ? banner.getConditionMatchMode()
                : BannerMatchMode.ALL;

        BannerAudienceRule rule = banner.getAudienceRule();
        return matchesRule(mode, matchMode, toRuleDTO(rule), ctx);
    }

    public boolean matchesRule(
            BannerAudienceMode mode,
            BannerMatchMode matchMode,
            BannerAudienceRuleDTO rule,
            AudienceContext ctx
    ) {
        // Blacklist always blocks first
        if (ctx.isAuthenticated() && rule != null) {
            if (ctx.getUserId() != null && containsId(rule.getExcludedUserIds(), ctx.getUserId())) {
                return false;
            }
            if (ctx.getAgencyId() != null && containsId(rule.getExcludedAgencyIds(), ctx.getAgencyId())) {
                return false;
            }
        }

        if (mode == BannerAudienceMode.ALL) {
            return true;
        }
        if (mode == BannerAudienceMode.GUEST_ONLY) {
            return !ctx.isAuthenticated();
        }
        if (mode == BannerAudienceMode.AUTHENTICATED_ONLY) {
            return ctx.isAuthenticated();
        }

        // FILTERED mode requires authentication
        if (!ctx.isAuthenticated()) {
            return false;
        }
        if (rule == null) {
            return true;
        }

        List<Boolean> checks = new ArrayList<>();

        if (hasItems(rule.getRoles())) {
            checks.add(ctx.getRole() != null && containsIgnoreCase(rule.getRoles(), ctx.getRole()));
        }
        if (hasItems(rule.getAgencyTypes())) {
            checks.add(ctx.getAgencyType() != null && containsIgnoreCase(rule.getAgencyTypes(), ctx.getAgencyType()));
        }
        if (hasItems(rule.getRankLevels())) {
            checks.add(ctx.getRankLevel() != null && containsIgnoreCase(rule.getRankLevels(), ctx.getRankLevel()));
        }
        if (hasItems(rule.getCustomerGroupIds())) {
            checks.add(ctx.getCustomerGroupId() != null && containsId(rule.getCustomerGroupIds(), ctx.getCustomerGroupId()));
        }
        if (hasItems(rule.getProvinces())) {
            checks.add(ctx.getProvince() != null && matchesProvince(rule.getProvinces(), ctx.getProvince()));
        }
        if (hasItems(rule.getAgencyStatuses())) {
            checks.add(ctx.getAgencyStatus() != null && containsIgnoreCase(rule.getAgencyStatuses(), ctx.getAgencyStatus()));
        }
        if (hasItems(rule.getCustomerStatuses())) {
            checks.add(ctx.getCustomerStatus() != null && containsIgnoreCase(rule.getCustomerStatuses(), ctx.getCustomerStatus()));
        }
        if (rule.getHasHmn() != null) {
            checks.add(ctx.getHasHmn() != null && ctx.getHasHmn().equals(rule.getHasHmn()));
        }
        if (rule.getMinHmnAmount() != null) {
            checks.add(ctx.getHmnAmount() != null && ctx.getHmnAmount() >= rule.getMinHmnAmount());
        }

        boolean hasWhitelist = hasItems(rule.getIncludedUserIds()) || hasItems(rule.getIncludedAgencyIds());
        if (hasWhitelist) {
            boolean inUserWhitelist = ctx.getUserId() != null && containsId(rule.getIncludedUserIds(), ctx.getUserId());
            boolean inAgencyWhitelist = ctx.getAgencyId() != null && containsId(rule.getIncludedAgencyIds(), ctx.getAgencyId());
            checks.add(inUserWhitelist || inAgencyWhitelist);
        }

        if (checks.isEmpty()) {
            return true;
        }

        if (matchMode == BannerMatchMode.ANY) {
            return checks.stream().anyMatch(Boolean::booleanValue);
        }
        return checks.stream().allMatch(Boolean::booleanValue);
    }

    public AudiencePreviewResponse previewAudience(AudiencePreviewRequest request) {
        AudiencePreviewResponse res = new AudiencePreviewResponse();
        BannerAudienceMode mode = request.getAudienceMode() != null
                ? request.getAudienceMode()
                : BannerAudienceMode.ALL;
        BannerMatchMode matchMode = request.getConditionMatchMode() != null
                ? request.getConditionMatchMode()
                : BannerMatchMode.ALL;
        BannerAudienceRuleDTO rule = request.getAudienceRule();

        if (mode == BannerAudienceMode.ALL || mode == BannerAudienceMode.GUEST_ONLY) {
            res.setIncludesGuests(true);
        }

        if (mode == BannerAudienceMode.GUEST_ONLY) {
            return res;
        }

        List<Agency> agencies = agencyRepository.findAll();
        List<User> users = userRepository.findAll();

        // Preload latest rank per agency
        Map<Long, String> latestRankMap = new HashMap<>();
        for (AgencyRanking ranking : agencyRankingRepository.findAll()) {
            if (ranking.getAgency() != null) {
                latestRankMap.putIfAbsent(ranking.getAgency().getId(), ranking.getRankLevel());
            }
        }

        Map<Long, Customer> customerByUser = new HashMap<>();
        for (Customer c : customerRepository.findAll()) {
            if (c.getUserId() != null) {
                customerByUser.put(c.getUserId(), c);
            }
        }

        long matchedAgencies = 0;
        for (Agency a : agencies) {
            AudienceContext ctx = new AudienceContext();
            ctx.setAuthenticated(true);
            ctx.setPrincipalType("AGENCY");
            ctx.setPrincipalId(a.getId());
            ctx.setAgencyId(a.getId());
            ctx.setRole("AGENCY");
            ctx.setAgencyType(a.getType() != null ? a.getType().name() : null);
            ctx.setAgencyStatus(a.getStatus() != null ? a.getStatus().name() : null);
            ctx.setProvince(a.getOldProvinceName());
            ctx.setHasHmn(a.isHasHmn());
            ctx.setHmnAmount(a.getHmnAmount());
            ctx.setRankLevel(latestRankMap.get(a.getId()));

            if (matchesRule(mode, matchMode, rule, ctx)) {
                matchedAgencies++;
                if (res.getSamples().size() < 10) {
                    String detail = String.format("%s · %s · %s",
                            ctx.getAgencyType() != null ? ctx.getAgencyType() : "—",
                            ctx.getRankLevel() != null ? ctx.getRankLevel() : "Chưa xếp hạng",
                            ctx.getProvince() != null ? ctx.getProvince() : "Chưa rõ tỉnh");
                    res.getSamples().add(new AudiencePreviewResponse.SampleRecipient(
                            "AGENCY", a.getId(), a.getName(), detail));
                }
            }
        }

        long matchedUsers = 0;
        for (User u : users) {
            AudienceContext ctx = new AudienceContext();
            ctx.setAuthenticated(true);
            ctx.setPrincipalType("USER");
            ctx.setPrincipalId(u.getId());
            ctx.setUserId(u.getId());
            ctx.setRole(u.getRole() != null ? u.getRole().name() : null);
            if (u.getCustomerGroup() != null) {
                ctx.setCustomerGroupId(u.getCustomerGroup().getId());
            }
            Customer c = customerByUser.get(u.getId());
            if (c != null) {
                ctx.setCustomerStatus(c.getStatus() != null ? c.getStatus().name() : null);
                ctx.setAgencyId(c.getAgencyId());
            }
            if (matchesRule(mode, matchMode, rule, ctx)) {
                matchedUsers++;
                if (res.getSamples().size() < 10) {
                    String name = u.getOrganizationName() != null && !u.getOrganizationName().isBlank()
                            ? u.getOrganizationName()
                            : u.getUsername();
                    String detail = String.format("Role: %s%s",
                            ctx.getRole() != null ? ctx.getRole() : "—",
                            u.getCustomerGroup() != null ? " · Nhóm: " + u.getCustomerGroup().getName() : "");
                    res.getSamples().add(new AudiencePreviewResponse.SampleRecipient(
                            "USER", u.getId(), name, detail));
                }
            }
        }

        res.setMatchedAgencies(matchedAgencies);
        res.setMatchedUsers(matchedUsers);
        res.setTotalMatched(matchedAgencies + matchedUsers);
        return res;
    }

    public static BannerAudienceRuleDTO toRuleDTO(BannerAudienceRule entity) {
        if (entity == null) return new BannerAudienceRuleDTO();
        BannerAudienceRuleDTO dto = new BannerAudienceRuleDTO();
        dto.setRoles(splitStrings(entity.getRoles()));
        dto.setAgencyTypes(splitStrings(entity.getAgencyTypes()));
        dto.setRankLevels(splitStrings(entity.getRankLevels()));
        dto.setCustomerGroupIds(splitLongs(entity.getCustomerGroupIds()));
        dto.setProvinces(splitStrings(entity.getProvinces()));
        dto.setAgencyStatuses(splitStrings(entity.getAgencyStatuses()));
        dto.setCustomerStatuses(splitStrings(entity.getCustomerStatuses()));
        dto.setHasHmn(entity.getHasHmn());
        dto.setMinHmnAmount(entity.getMinHmnAmount());
        dto.setIncludedUserIds(splitLongs(entity.getIncludedUserIds()));
        dto.setExcludedUserIds(splitLongs(entity.getExcludedUserIds()));
        dto.setIncludedAgencyIds(splitLongs(entity.getIncludedAgencyIds()));
        dto.setExcludedAgencyIds(splitLongs(entity.getExcludedAgencyIds()));
        return dto;
    }

    public static void applyRuleDTO(BannerAudienceRuleDTO dto, BannerAudienceRule entity) {
        if (dto == null) dto = new BannerAudienceRuleDTO();
        entity.setRoles(joinStrings(dto.getRoles()));
        entity.setAgencyTypes(joinStrings(dto.getAgencyTypes()));
        entity.setRankLevels(joinStrings(dto.getRankLevels()));
        entity.setCustomerGroupIds(joinLongs(dto.getCustomerGroupIds()));
        entity.setProvinces(joinStrings(dto.getProvinces()));
        entity.setAgencyStatuses(joinStrings(dto.getAgencyStatuses()));
        entity.setCustomerStatuses(joinStrings(dto.getCustomerStatuses()));
        entity.setHasHmn(dto.getHasHmn());
        entity.setMinHmnAmount(dto.getMinHmnAmount());
        entity.setIncludedUserIds(joinLongs(dto.getIncludedUserIds()));
        entity.setExcludedUserIds(joinLongs(dto.getExcludedUserIds()));
        entity.setIncludedAgencyIds(joinLongs(dto.getIncludedAgencyIds()));
        entity.setExcludedAgencyIds(joinLongs(dto.getExcludedAgencyIds()));
    }

    private static boolean hasItems(List<?> list) {
        return list != null && !list.isEmpty();
    }

    private static boolean containsIgnoreCase(List<String> list, String value) {
        if (list == null || value == null) return false;
        String target = value.trim();
        return list.stream().anyMatch(item -> item != null && item.trim().equalsIgnoreCase(target));
    }

    private static boolean matchesProvince(List<String> list, String province) {
        if (list == null || province == null) return false;
        String normTarget = normalizeProvince(province);
        return list.stream().anyMatch(item -> {
            if (item == null) return false;
            String normItem = normalizeProvince(item);
            return normTarget.equals(normItem) || normTarget.contains(normItem) || normItem.contains(normTarget);
        });
    }

    private static String normalizeProvince(String s) {
        return s.trim().toLowerCase()
                .replace("thành phố ", "")
                .replace("tỉnh ", "")
                .replace("tp. ", "")
                .replace("tp ", "");
    }

    private static boolean containsId(List<Long> ids, Long id) {
        return ids != null && id != null && ids.contains(id);
    }

    private static List<String> splitStrings(String raw) {
        if (raw == null || raw.isBlank()) return new ArrayList<>();
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private static List<Long> splitLongs(String raw) {
        if (raw == null || raw.isBlank()) return new ArrayList<>();
        List<Long> result = new ArrayList<>();
        for (String part : raw.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) {
                try {
                    result.add(Long.parseLong(trimmed));
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return result;
    }

    private static String joinStrings(List<String> list) {
        if (list == null || list.isEmpty()) return null;
        return list.stream().filter(Objects::nonNull).map(String::trim)
                .filter(s -> !s.isEmpty()).distinct().collect(Collectors.joining(","));
    }

    private static String joinLongs(List<Long> list) {
        if (list == null || list.isEmpty()) return null;
        return list.stream().filter(Objects::nonNull).distinct()
                .map(String::valueOf).collect(Collectors.joining(","));
    }
}

