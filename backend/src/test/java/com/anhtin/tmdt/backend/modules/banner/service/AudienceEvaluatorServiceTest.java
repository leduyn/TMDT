package com.anhtin.tmdt.backend.modules.banner.service;

import com.anhtin.tmdt.backend.modules.banner.dto.BannerAudienceRuleDTO;
import com.anhtin.tmdt.backend.modules.banner.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AudienceEvaluatorServiceTest {

    private AudienceEvaluatorService evaluator;

    @BeforeEach
    void setUp() {
        evaluator = new AudienceEvaluatorService();
    }

    @Test
    void allModeMatchesGuestAndAuthenticated() {
        Banner banner = new Banner();
        banner.setAudienceMode(BannerAudienceMode.ALL);

        assertTrue(evaluator.matches(banner, AudienceContext.guest()));

        AudienceContext userCtx = new AudienceContext();
        userCtx.setAuthenticated(true);
        userCtx.setUserId(10L);
        assertTrue(evaluator.matches(banner, userCtx));
    }

    @Test
    void guestOnlyModeMatchesOnlyUnauthenticated() {
        Banner banner = new Banner();
        banner.setAudienceMode(BannerAudienceMode.GUEST_ONLY);

        assertTrue(evaluator.matches(banner, AudienceContext.guest()));

        AudienceContext authCtx = new AudienceContext();
        authCtx.setAuthenticated(true);
        assertFalse(evaluator.matches(banner, authCtx));
    }

    @Test
    void filteredModeEvaluatesAllAndAnyConditions() {
        BannerAudienceRuleDTO rule = new BannerAudienceRuleDTO();
        rule.setRoles(List.of("AGENCY"));
        rule.setAgencyTypes(List.of("WHOLESALE"));
        rule.setRankLevels(List.of("GOLD", "DIAMOND"));
        rule.setProvinces(List.of("Hồ Chí Minh"));
        rule.setHasHmn(true);

        AudienceContext goldWholesaleHcm = new AudienceContext();
        goldWholesaleHcm.setAuthenticated(true);
        goldWholesaleHcm.setRole("AGENCY");
        goldWholesaleHcm.setAgencyId(5L);
        goldWholesaleHcm.setAgencyType("WHOLESALE");
        goldWholesaleHcm.setRankLevel("GOLD");
        goldWholesaleHcm.setProvince("Thành phố Hồ Chí Minh");
        goldWholesaleHcm.setHasHmn(true);

        assertTrue(evaluator.matchesRule(BannerAudienceMode.FILTERED, BannerMatchMode.ALL, rule, goldWholesaleHcm));

        AudienceContext retailHanoi = new AudienceContext();
        retailHanoi.setAuthenticated(true);
        retailHanoi.setRole("AGENCY");
        retailHanoi.setAgencyId(6L);
        retailHanoi.setAgencyType("RETAIL");
        retailHanoi.setRankLevel("SILVER");
        retailHanoi.setProvince("Hà Nội");
        retailHanoi.setHasHmn(false);

        assertFalse(evaluator.matchesRule(BannerAudienceMode.FILTERED, BannerMatchMode.ALL, rule, retailHanoi));
        // ANY mode matches because role is AGENCY
        assertTrue(evaluator.matchesRule(BannerAudienceMode.FILTERED, BannerMatchMode.ANY, rule, retailHanoi));
    }

    @Test
    void blacklistOverridesWhitelistAndAllMode() {
        BannerAudienceRuleDTO rule = new BannerAudienceRuleDTO();
        rule.setIncludedAgencyIds(List.of(10L, 20L));
        rule.setExcludedAgencyIds(List.of(20L));

        AudienceContext agency10 = new AudienceContext();
        agency10.setAuthenticated(true);
        agency10.setAgencyId(10L);

        AudienceContext agency20 = new AudienceContext();
        agency20.setAuthenticated(true);
        agency20.setAgencyId(20L);

        assertTrue(evaluator.matchesRule(BannerAudienceMode.FILTERED, BannerMatchMode.ALL, rule, agency10));
        assertFalse(evaluator.matchesRule(BannerAudienceMode.FILTERED, BannerMatchMode.ALL, rule, agency20));
        assertFalse(evaluator.matchesRule(BannerAudienceMode.ALL, BannerMatchMode.ALL, rule, agency20));
    }
}

