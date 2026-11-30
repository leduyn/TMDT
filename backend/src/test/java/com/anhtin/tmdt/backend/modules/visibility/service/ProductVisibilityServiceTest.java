package com.anhtin.tmdt.backend.modules.visibility.service;

import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.visibility.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

class ProductVisibilityServiceTest {

    private ProductVisibilityService service;
    private Category rootCat;
    private Category branchCat;
    private Category leafCat;
    private Map<Long, Category> categoryMap;
    private Product product;

    @BeforeEach
    void setUp() {
        service = new ProductVisibilityService();

        rootCat = new Category();
        rootCat.setId(1L);
        rootCat.setName("Root");
        rootCat.setLevel(0);

        branchCat = new Category();
        branchCat.setId(2L);
        branchCat.setName("Branch");
        branchCat.setParent(rootCat);
        branchCat.setLevel(1);

        leafCat = new Category();
        leafCat.setId(3L);
        leafCat.setName("Leaf");
        leafCat.setParent(branchCat);
        leafCat.setLevel(2);

        categoryMap = Map.of(1L, rootCat, 2L, branchCat, 3L, leafCat);

        product = new Product();
        product.setId(100L);
        product.setName("Test Product");
        product.setCategory(leafCat);
        product.setStatus("ACTIVE");
        product.setIsWebVisible(true);
    }

    private ProductVisibilityContext buildViewer(Long agencyId, String channel, String rank, Long regionId, String oldProv, String newProv) {
        ProductVisibilityContext ctx = new ProductVisibilityContext();
        ctx.setAgencyId(agencyId);
        ctx.setCustomerChannel(channel);
        ctx.setRankLevel(rank);
        ctx.setBusinessRegionId(regionId);
        ctx.setLegacyProvinceCode(oldProv);
        ctx.setCurrentProvinceCode(newProv);
        ctx.setChannel("WEB");
        return ctx;
    }

    @Test
    void directAgencyBeatsAttributeFilterEvenOnRootCategory() {
        ProductVisibilityRule filterHideLeaf = new ProductVisibilityRule();
        filterHideLeaf.setId(1L);
        filterHideLeaf.setName("Hide leaf for wholesale gold");
        filterHideLeaf.setAction(VisibilityAction.HIDE);
        filterHideLeaf.setScopeType(VisibilityScopeType.CATEGORY);
        filterHideLeaf.setCategoryIds(Set.of(3L));
        filterHideLeaf.setCustomerChannels("WHOLESALE");
        filterHideLeaf.setRankLevels("GOLD");
        filterHideLeaf.setStartDate(LocalDateTime.now().minusDays(1));

        ProductVisibilityRule directAgencyShowRoot = new ProductVisibilityRule();
        directAgencyShowRoot.setId(2L);
        directAgencyShowRoot.setName("Show root for Agency #55");
        directAgencyShowRoot.setAction(VisibilityAction.SHOW);
        directAgencyShowRoot.setScopeType(VisibilityScopeType.CATEGORY);
        directAgencyShowRoot.setCategoryIds(Set.of(1L));
        directAgencyShowRoot.setIncludedAgencyIds(Set.of(55L));
        directAgencyShowRoot.setStartDate(LocalDateTime.now().minusDays(10));

        ProductVisibilityContext ctx = buildViewer(55L, "WHOLESALE", "GOLD", 1L, "79", "79");
        var outcome = service.evaluateVisibility(product, ctx, List.of(filterHideLeaf, directAgencyShowRoot), categoryMap);

        assertTrue(outcome.visible);
        assertEquals(2L, outcome.winningMatch.rule.getId());
    }

    @Test
    void leafCategoryBeatsBranchAndRootCategory() {
        ProductVisibilityRule rootHide = new ProductVisibilityRule();
        rootHide.setId(10L);
        rootHide.setAction(VisibilityAction.HIDE);
        rootHide.setScopeType(VisibilityScopeType.CATEGORY);
        rootHide.setCategoryIds(Set.of(1L)); // Gốc
        rootHide.setCustomerChannels("WHOLESALE");
        rootHide.setStartDate(LocalDateTime.now().minusDays(1));

        ProductVisibilityRule branchHide = new ProductVisibilityRule();
        branchHide.setId(11L);
        branchHide.setAction(VisibilityAction.HIDE);
        branchHide.setScopeType(VisibilityScopeType.CATEGORY);
        branchHide.setCategoryIds(Set.of(2L)); // Nhánh
        branchHide.setCustomerChannels("WHOLESALE");
        branchHide.setStartDate(LocalDateTime.now().minusDays(1));

        ProductVisibilityRule leafShow = new ProductVisibilityRule();
        leafShow.setId(12L);
        leafShow.setAction(VisibilityAction.SHOW);
        leafShow.setScopeType(VisibilityScopeType.CATEGORY);
        leafShow.setCategoryIds(Set.of(3L)); // Ngọn
        leafShow.setCustomerChannels("WHOLESALE");
        leafShow.setStartDate(LocalDateTime.now().minusDays(5));

        ProductVisibilityContext ctx = buildViewer(10L, "WHOLESALE", "SILVER", 2L, "01", "01");
        var outcome = service.evaluateVisibility(product, ctx, List.of(rootHide, branchHide, leafShow), categoryMap);

        assertTrue(outcome.visible);
        assertEquals(12L, outcome.winningMatch.rule.getId());
    }

    @Test
    void moreMatchedConditionsBeatsFewerMatchedConditions() {
        ProductVisibilityRule oneCondShow = new ProductVisibilityRule();
        oneCondShow.setId(20L);
        oneCondShow.setAction(VisibilityAction.SHOW);
        oneCondShow.setScopeType(VisibilityScopeType.CATEGORY);
        oneCondShow.setCategoryIds(Set.of(3L));
        oneCondShow.setCustomerChannels("WHOLESALE"); // 1 condition
        oneCondShow.setStartDate(LocalDateTime.now().minusHours(1));

        ProductVisibilityRule threeCondHide = new ProductVisibilityRule();
        threeCondHide.setId(21L);
        threeCondHide.setAction(VisibilityAction.HIDE);
        threeCondHide.setScopeType(VisibilityScopeType.CATEGORY);
        threeCondHide.setCategoryIds(Set.of(3L));
        threeCondHide.setCustomerChannels("WHOLESALE");
        threeCondHide.setRankLevels("GOLD");
        threeCondHide.setBusinessRegionIds("9"); // 3 conditions
        threeCondHide.setStartDate(LocalDateTime.now().minusDays(10));

        ProductVisibilityContext ctx = buildViewer(10L, "WHOLESALE", "GOLD", 9L, "79", "79");
        var outcome = service.evaluateVisibility(product, ctx, List.of(oneCondShow, threeCondHide), categoryMap);

        assertFalse(outcome.visible);
        assertEquals(21L, outcome.winningMatch.rule.getId());
        assertEquals(3, outcome.winningMatch.matchedConditionCount);
    }

    @Test
    void mostRecentStartDateWinsWhenAllHigherPrioritiesTie() {
        ProductVisibilityRule olderHide = new ProductVisibilityRule();
        olderHide.setId(30L);
        olderHide.setAction(VisibilityAction.HIDE);
        olderHide.setScopeType(VisibilityScopeType.CATEGORY);
        olderHide.setCategoryIds(Set.of(3L));
        olderHide.setCustomerChannels("RETAIL");
        olderHide.setLegacyProvinceCodes("48");
        olderHide.setStartDate(LocalDateTime.now().minusDays(10));

        ProductVisibilityRule newerShow = new ProductVisibilityRule();
        newerShow.setId(31L);
        newerShow.setAction(VisibilityAction.SHOW);
        newerShow.setScopeType(VisibilityScopeType.CATEGORY);
        newerShow.setCategoryIds(Set.of(3L));
        newerShow.setCustomerChannels("RETAIL");
        newerShow.setLegacyProvinceCodes("48");
        newerShow.setStartDate(LocalDateTime.now().minusHours(2));

        ProductVisibilityContext ctx = buildViewer(10L, "RETAIL", "BRONZE", 1L, "48", "48");
        var outcome = service.evaluateVisibility(product, ctx, List.of(olderHide, newerShow), categoryMap);

        assertTrue(outcome.visible);
        assertEquals(31L, outcome.winningMatch.rule.getId());
    }

    @Test
    void fallbackToDefaultProductVisibilityWhenNoRuleMatches() {
        product.setIsWebVisible(false);
        ProductVisibilityContext ctx = buildViewer(10L, "RETAIL", "BRONZE", 1L, "48", "48");
        var outcome = service.evaluateVisibility(product, ctx, List.of(), categoryMap);

        assertFalse(outcome.visible);
        assertNull(outcome.winningMatch);
    }

    @Test
    void visibilityProfileWithPerItemActionsEvaluatesPrecedenceCorrectly() {
        ProductVisibilityProfile profile = new ProductVisibilityProfile();
        profile.setId(99L);
        profile.setName("Đại lý Vàng Miền Nam");
        profile.setActive(true);
        profile.setCustomerChannels("WHOLESALE");
        profile.setRankLevels("GOLD");

        ProductVisibilityProfileItem branchHide = new ProductVisibilityProfileItem();
        branchHide.setProfile(profile);
        branchHide.setTargetType(VisibilityTargetType.CATEGORY);
        branchHide.setTargetId(2L); // Nhánh
        branchHide.setAction(VisibilityAction.HIDE);
        branchHide.setEffectiveAt(LocalDateTime.now().minusDays(1));

        ProductVisibilityProfileItem productShow = new ProductVisibilityProfileItem();
        productShow.setProfile(profile);
        productShow.setTargetType(VisibilityTargetType.PRODUCT);
        productShow.setTargetId(100L); // Sản phẩm cụ thể
        productShow.setAction(VisibilityAction.SHOW);
        productShow.setEffectiveAt(LocalDateTime.now().minusDays(2));

        profile.setItems(List.of(branchHide, productShow));

        ProductVisibilityContext ctx = buildViewer(10L, "WHOLESALE", "GOLD", 1L, "79", "79");
        var outcome = service.evaluateVisibility(product, ctx, List.of(), List.of(profile), categoryMap);

        assertTrue(outcome.visible);
        assertEquals(1000, outcome.winningMatch.scopeRank);
    }
}

