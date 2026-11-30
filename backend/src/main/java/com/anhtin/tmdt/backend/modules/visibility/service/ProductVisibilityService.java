package com.anhtin.tmdt.backend.modules.visibility.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.customer.entity.Customer;
import com.anhtin.tmdt.backend.modules.customer.repository.CustomerRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Category;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.product.repository.CategoryRepository;
import com.anhtin.tmdt.backend.modules.product.repository.ProductRepository;
import com.anhtin.tmdt.backend.modules.visibility.dto.ProductVisibilityRuleDTO;
import com.anhtin.tmdt.backend.modules.visibility.dto.ProductVisibilityRuleRequest;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilitySimulationRequest;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilitySimulationResponse;
import com.anhtin.tmdt.backend.modules.visibility.entity.*;
import com.anhtin.tmdt.backend.modules.visibility.repository.ProductVisibilityProfileRepository;
import com.anhtin.tmdt.backend.modules.visibility.repository.ProductVisibilityRuleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ProductVisibilityService {

    @Autowired
    private ProductVisibilityRuleRepository ruleRepository;

    @Autowired(required = false)
    private ProductVisibilityProfileRepository profileRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductVisibilityContextResolver contextResolver;

    // ─────────────────────────── Admin CRUD ───────────────────────────

    @Transactional(readOnly = true)
    public List<ProductVisibilityRuleDTO> getAllRules() {
        List<ProductVisibilityRule> rules = ruleRepository.findAllByOrderByUpdatedAtDescIdDesc();
        return rules.stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductVisibilityRuleDTO getRuleById(Long id) {
        ProductVisibilityRule rule = ruleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy quy tắc hiển thị #" + id));
        return toDTO(rule);
    }

    @Transactional
    public ProductVisibilityRuleDTO createRule(ProductVisibilityRuleRequest req, String username) {
        ProductVisibilityRule rule = new ProductVisibilityRule();
        rule.setCreatedBy(username);
        applyRequest(rule, req);
        return toDTO(ruleRepository.save(rule));
    }

    @Transactional
    public ProductVisibilityRuleDTO updateRule(Long id, ProductVisibilityRuleRequest req) {
        ProductVisibilityRule rule = ruleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy quy tắc hiển thị #" + id));
        applyRequest(rule, req);
        return toDTO(ruleRepository.save(rule));
    }

    @Transactional
    public ProductVisibilityRuleDTO toggleRule(Long id) {
        ProductVisibilityRule rule = ruleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy quy tắc hiển thị #" + id));
        rule.setActive(!rule.isActive());
        return toDTO(ruleRepository.save(rule));
    }

    @Transactional
    public void deleteRule(Long id) {
        ruleRepository.deleteById(id);
    }

    private void applyRequest(ProductVisibilityRule rule, ProductVisibilityRuleRequest req) {
        rule.setName(req.getName().trim());
        rule.setDescription(req.getDescription());
        rule.setAction(VisibilityAction.valueOf(
                req.getAction() != null ? req.getAction().trim().toUpperCase() : "HIDE"));
        rule.setChannel(VisibilityChannel.valueOf(
                req.getChannel() != null ? req.getChannel().trim().toUpperCase() : "ALL"));
        rule.setScopeType(VisibilityScopeType.valueOf(
                req.getScopeType() != null ? req.getScopeType().trim().toUpperCase() : "CATEGORY"));
        rule.setActive(req.getActive() == null || req.getActive());
        rule.setStartDate(req.getStartDate());
        rule.setEndDate(req.getEndDate());

        rule.setCustomerChannels(joinStrings(req.getCustomerChannels()));
        rule.setRankLevels(joinStrings(req.getRankLevels()));
        rule.setCustomerGroupIds(joinLongs(req.getCustomerGroupIds()));
        rule.setBusinessRegionIds(joinLongs(req.getBusinessRegionIds()));
        rule.setLegacyProvinceCodes(joinStrings(req.getLegacyProvinceCodes()));
        rule.setCurrentProvinceCodes(joinStrings(req.getCurrentProvinceCodes()));

        if (rule.getProductIds() == null) rule.setProductIds(new HashSet<>());
        else rule.getProductIds().clear();
        if (req.getProductIds() != null) rule.getProductIds().addAll(req.getProductIds());

        if (rule.getCategoryIds() == null) rule.setCategoryIds(new HashSet<>());
        else rule.getCategoryIds().clear();
        if (req.getCategoryIds() != null) rule.getCategoryIds().addAll(req.getCategoryIds());

        if (rule.getIncludedAgencyIds() == null) rule.setIncludedAgencyIds(new HashSet<>());
        else rule.getIncludedAgencyIds().clear();
        if (req.getIncludedAgencyIds() != null) rule.getIncludedAgencyIds().addAll(req.getIncludedAgencyIds());

        if (rule.getIncludedCustomerIds() == null) rule.setIncludedCustomerIds(new HashSet<>());
        else rule.getIncludedCustomerIds().clear();
        if (req.getIncludedCustomerIds() != null) rule.getIncludedCustomerIds().addAll(req.getIncludedCustomerIds());
    }

    // ─────────────────────────── Runtime Filtering ───────────────────────────

    @Transactional(readOnly = true)
    public List<Product> filterVisibleProducts(List<Product> products, Authentication auth, Long agencyId, Long customerId) {
        if (products == null || products.isEmpty()) return List.of();
        ProductVisibilityContext ctx = contextResolver.resolve(auth, agencyId, customerId, "WEB");
        if (ctx.isBypassVisibility()) {
            return products;
        }
        List<ProductVisibilityRule> rules = ruleRepository.findEffectiveRules(LocalDateTime.now());
        List<ProductVisibilityProfile> profiles = profileRepository != null ? profileRepository.findByActiveTrue() : List.of();
        Map<Long, Category> categoryMap = buildCategoryMap();
        return products.stream()
                .filter(p -> evaluateVisibility(p, ctx, rules, profiles, categoryMap).visible)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public boolean isProductVisible(Product product, Authentication auth, Long agencyId, Long customerId) {
        ProductVisibilityContext ctx = contextResolver.resolve(auth, agencyId, customerId, "WEB");
        if (ctx.isBypassVisibility()) {
            return true;
        }
        List<ProductVisibilityRule> rules = ruleRepository.findEffectiveRules(LocalDateTime.now());
        List<ProductVisibilityProfile> profiles = profileRepository != null ? profileRepository.findByActiveTrue() : List.of();
        Map<Long, Category> categoryMap = buildCategoryMap();
        return evaluateVisibility(product, ctx, rules, profiles, categoryMap).visible;
    }

    @Transactional(readOnly = true)
    public VisibilitySimulationResponse simulate(VisibilitySimulationRequest req) {
        Product product = productRepository.findById(req.getProductId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm #" + req.getProductId()));

        ProductVisibilityContext ctx = contextResolver.resolve(
                null, req.getAgencyId(), req.getCustomerId(), req.getChannel());
        ctx.setBypassVisibility(false);

        if (req.getCustomerChannel() != null && !req.getCustomerChannel().isBlank()) {
            ctx.setCustomerChannel(req.getCustomerChannel().trim().toUpperCase());
        }
        if (req.getRankLevel() != null && !req.getRankLevel().isBlank()) {
            ctx.setRankLevel(req.getRankLevel().trim().toUpperCase());
        }
        if (req.getBusinessRegionId() != null) {
            ctx.setBusinessRegionId(req.getBusinessRegionId());
        }
        if (req.getLegacyProvinceCode() != null && !req.getLegacyProvinceCode().isBlank()) {
            ctx.setLegacyProvinceCode(req.getLegacyProvinceCode().trim());
        }
        if (req.getCurrentProvinceCode() != null && !req.getCurrentProvinceCode().isBlank()) {
            ctx.setCurrentProvinceCode(req.getCurrentProvinceCode().trim());
        }

        List<ProductVisibilityRule> rules = ruleRepository.findEffectiveRules(LocalDateTime.now());
        List<ProductVisibilityProfile> profiles = profileRepository != null ? profileRepository.findByActiveTrue() : List.of();
        Map<Long, Category> categoryMap = buildCategoryMap();
        EvaluationOutcome outcome = evaluateVisibility(product, ctx, rules, profiles, categoryMap);

        VisibilitySimulationResponse resp = new VisibilitySimulationResponse();
        resp.setProductId(product.getId());
        resp.setProductName(product.getName());
        resp.setVisible(outcome.visible);
        resp.setDecisionSource(outcome.winningMatch != null ? "RULE" : "DEFAULT_PRODUCT");
        if (outcome.winningMatch != null) {
            ProductVisibilityRule w = outcome.winningMatch.rule;
            resp.setWinningRuleId(w.getId());
            resp.setWinningRuleName(w.getName());
            resp.setWinningAction(w.getAction().name());
        }
        resp.setResolvedContextSummary(String.format(
                "Agency=%s | Customer=%s | Kênh=%s | Cấp bậc=%s | KV=%s | Tỉnh cũ=%s | Tỉnh mới=%s",
                ctx.getAgencyId(), ctx.getCustomerId(), ctx.getCustomerChannel(),
                ctx.getRankLevel(), ctx.getBusinessRegionId(),
                ctx.getLegacyProvinceCode() != null ? ctx.getLegacyProvinceCode() : ctx.getLegacyProvinceName(),
                ctx.getCurrentProvinceCode() != null ? ctx.getCurrentProvinceCode() : ctx.getCurrentProvinceName()
        ));

        for (MatchedRule m : outcome.sortedMatches) {
            VisibilitySimulationResponse.MatchedRuleTrace trace = new VisibilitySimulationResponse.MatchedRuleTrace();
            trace.setRuleId(m.rule.getId());
            trace.setRuleName(m.rule.getName());
            trace.setAction(m.rule.getAction().name());
            trace.setDirectPriority(m.directPriority);
            trace.setPriority1Score(m.directPriority);
            trace.setPriority2Score(m.matchedConditionCount);
            trace.setPriorityLabel(formatPriorityLabel(m.directPriority, m.matchedConditionCount));
            trace.setScopeRank(m.scopeRank);
            trace.setMatchedConditionCount(m.matchedConditionCount);
            trace.setEffectiveStart(m.effectiveStart);
            trace.setWinner(outcome.winningMatch != null && Objects.equals(m.rule.getId(), outcome.winningMatch.rule.getId()));
            trace.setReason(m.reason);
            resp.getMatchedRules().add(trace);
        }
        return resp;
    }

    public static String formatPriorityLabel(int p1, int p2) {
        if (p1 > 0 && p2 > 0) {
            return String.format("(ƯT 1 + %d) + (ƯT 2 + %d)", p1, p2);
        } else if (p1 > 0) {
            return String.format("ƯT 1 + %d", p1);
        } else if (p2 > 0) {
            return String.format("ƯT 2 + %d", p2);
        } else {
            return "Tất cả (0)";
        }
    }

    // ─────────────────────────── Core Precedence Engine ───────────────────────────

    public EvaluationOutcome evaluateVisibility(
            Product product,
            ProductVisibilityContext ctx,
            List<ProductVisibilityRule> effectiveRules,
            Map<Long, Category> categoryMap
    ) {
        return evaluateVisibility(product, ctx, effectiveRules, List.of(), categoryMap);
    }

    public EvaluationOutcome evaluateVisibility(
            Product product,
            ProductVisibilityContext ctx,
            List<ProductVisibilityRule> effectiveRules,
            List<ProductVisibilityProfile> activeProfiles,
            Map<Long, Category> categoryMap
    ) {
        List<MatchedRule> matches = new ArrayList<>();

        for (ProductVisibilityRule rule : effectiveRules) {
            if (!matchesChannel(rule.getChannel(), ctx.getChannel())) continue;

            ScopeMatch scopeMatch = matchScope(product, rule, categoryMap);
            if (!scopeMatch.matched) continue;

            AudienceMatch audienceMatch = matchAudience(rule, ctx);
            if (!audienceMatch.matched) continue;

            LocalDateTime effectiveStart = rule.getStartDate() != null ? rule.getStartDate() : rule.getCreatedAt();
            String reason = String.format("Phạm vi=%s (rank=%d), Đối tượng=%s, Số ĐK thỏa=%d",
                    scopeMatch.label, scopeMatch.scopeRank, audienceMatch.label, audienceMatch.matchedConditionCount);
            matches.add(new MatchedRule(
                    rule,
                    audienceMatch.directPriority,
                    scopeMatch.scopeRank,
                    audienceMatch.matchedConditionCount,
                    effectiveStart,
                    reason
            ));
        }

        if (activeProfiles != null) {
            for (ProductVisibilityProfile profile : activeProfiles) {
                if (!matchesChannel(profile.getChannel(), ctx.getChannel())) continue;
                if (profile.getItems() == null || profile.getItems().isEmpty()) continue;

                AudienceMatch audienceMatch = matchAudienceCriteria(
                        profile.getIncludedAgencyIds(),
                        profile.getIncludedCustomerIds(),
                        profile.getBusinessRegionIds(),
                        profile.getLegacyProvinceCodes(),
                        profile.getCurrentProvinceCodes(),
                        profile.getCustomerChannels(),
                        profile.getRankLevels(),
                        profile.getCustomerGroupIds(),
                        ctx
                );
                if (!audienceMatch.matched) continue;

                for (ProductVisibilityProfileItem pItem : profile.getItems()) {
                    ScopeMatch scopeMatch = matchProfileItemScope(product, pItem, categoryMap);
                    if (!scopeMatch.matched) continue;

                    ProductVisibilityRule syntheticRule = new ProductVisibilityRule();
                    syntheticRule.setId(profile.getId());
                    syntheticRule.setName("[Thiết lập] " + profile.getName());
                    syntheticRule.setAction(pItem.getAction());
                    syntheticRule.setUpdatedAt(pItem.getUpdatedAt());

                    LocalDateTime effectiveStart = pItem.getEffectiveAt() != null ? pItem.getEffectiveAt() : pItem.getUpdatedAt();
                    String reason = String.format("Thiết lập #%d | Phạm vi=%s (rank=%d), Đối tượng=%s, Số ĐK thỏa=%d",
                            profile.getId(), scopeMatch.label, scopeMatch.scopeRank, audienceMatch.label, audienceMatch.matchedConditionCount);
                    matches.add(new MatchedRule(
                            syntheticRule,
                            audienceMatch.directPriority,
                            scopeMatch.scopeRank,
                            audienceMatch.matchedConditionCount,
                            effectiveStart,
                            reason
                    ));
                }
            }
        }

        if (matches.isEmpty()) {
            boolean defaultVisible = isDefaultProductVisible(product, ctx.getChannel());
            return new EvaluationOutcome(defaultVisible, null, List.of());
        }

        matches.sort(RULE_PRECEDENCE_COMPARATOR);
        MatchedRule winner = matches.get(0);
        boolean visible = winner.rule.getAction() == VisibilityAction.SHOW;
        return new EvaluationOutcome(visible, winner, matches);
    }

    /**
     * Precedence order:
     * 1. Ưu tiên 1 (Chỉ định đích danh ĐL / KH): ĐL & KH (2) > ĐL hoặc KH (1) > Chung (0)
     * 2. Ưu tiên 2 (Số lượng điều kiện kết hợp thỏa mãn: 5..0 DESC)
     * 3. Category / Product specificity: Product (1000) > Leaf Category (100+level) > Branch > Root (100) > All (0)
     * 4. Most recent effective startDate (DESC), then updatedAt (DESC), then id (DESC)
     * 5. Tie-breaker: HIDE beats SHOW for safety
     */
    public static final Comparator<MatchedRule> RULE_PRECEDENCE_COMPARATOR = (a, b) -> {
        // 1. Ưu tiên 1 (Đích danh)
        int cmp = Integer.compare(b.directPriority, a.directPriority);
        if (cmp != 0) return cmp;

        // 2. Ưu tiên 2 (Số điều kiện kết hợp thỏa mãn)
        cmp = Integer.compare(b.matchedConditionCount, a.matchedConditionCount);
        if (cmp != 0) return cmp;

        // 3. Độ sâu Sản phẩm / Danh mục
        cmp = Integer.compare(b.scopeRank, a.scopeRank);
        if (cmp != 0) return cmp;

        LocalDateTime aStart = a.effectiveStart != null ? a.effectiveStart : LocalDateTime.MIN;
        LocalDateTime bStart = b.effectiveStart != null ? b.effectiveStart : LocalDateTime.MIN;
        cmp = bStart.compareTo(aStart);
        if (cmp != 0) return cmp;

        LocalDateTime aUpd = a.rule.getUpdatedAt() != null ? a.rule.getUpdatedAt() : LocalDateTime.MIN;
        LocalDateTime bUpd = b.rule.getUpdatedAt() != null ? b.rule.getUpdatedAt() : LocalDateTime.MIN;
        cmp = bUpd.compareTo(aUpd);
        if (cmp != 0) return cmp;

        long aId = a.rule.getId() != null ? a.rule.getId() : 0L;
        long bId = b.rule.getId() != null ? b.rule.getId() : 0L;
        cmp = Long.compare(bId, aId);
        if (cmp != 0) return cmp;

        if (a.rule.getAction() != b.rule.getAction()) {
            return a.rule.getAction() == VisibilityAction.HIDE ? -1 : 1;
        }
        return 0;
    };

    private boolean matchesChannel(VisibilityChannel ruleChannel, String channel) {
        if (ruleChannel == null || ruleChannel == VisibilityChannel.ALL) return true;
        return ruleChannel.name().equalsIgnoreCase(channel);
    }

    private ScopeMatch matchProfileItemScope(Product product, ProductVisibilityProfileItem item, Map<Long, Category> categoryMap) {
        if (item.getTargetType() == VisibilityTargetType.PRODUCT) {
            boolean hit = product.getId() != null && Objects.equals(item.getTargetId(), product.getId());
            return hit ? new ScopeMatch(true, 1000, "PRODUCT") : ScopeMatch.NO_MATCH;
        }
        return matchCategoryIdsScope(product, Set.of(item.getTargetId()), categoryMap);
    }

    private ScopeMatch matchScope(Product product, ProductVisibilityRule rule, Map<Long, Category> categoryMap) {
        VisibilityScopeType scopeType = rule.getScopeType() != null ? rule.getScopeType() : VisibilityScopeType.CATEGORY;
        if (scopeType == VisibilityScopeType.ALL) {
            return new ScopeMatch(true, 0, "ALL");
        }
        if (scopeType == VisibilityScopeType.PRODUCT) {
            boolean hit = product.getId() != null && rule.getProductIds().contains(product.getId());
            return hit ? new ScopeMatch(true, 1000, "PRODUCT") : ScopeMatch.NO_MATCH;
        }
        return matchCategoryIdsScope(product, rule.getCategoryIds(), categoryMap);
    }

    private ScopeMatch matchCategoryIdsScope(Product product, Set<Long> targetCategoryIds, Map<Long, Category> categoryMap) {
        // CATEGORY: check Ngọn -> Nhánh -> Gốc by walking ancestor chain and picking max level matched
        if (targetCategoryIds == null || targetCategoryIds.isEmpty() || product.getCategory() == null) {
            return ScopeMatch.NO_MATCH;
        }
        int bestLevel = -1;
        Category cursor = product.getCategory();
        Set<Long> visited = new HashSet<>();
        List<Category> chain = new ArrayList<>();
        while (cursor != null && cursor.getId() != null && visited.add(cursor.getId())) {
            Category hydrated = categoryMap.getOrDefault(cursor.getId(), cursor);
            chain.add(hydrated);
            cursor = hydrated.getParent();
        }
        int totalDepth = chain.size();
        for (int i = 0; i < chain.size(); i++) {
            Category cat = chain.get(i);
            if (targetCategoryIds.contains(cat.getId())) {
                int level = cat.getLevel() != null ? cat.getLevel() : (totalDepth - 1 - i);
                if (level > bestLevel) {
                    bestLevel = level;
                }
            }
        }
        if (bestLevel < 0) {
            return ScopeMatch.NO_MATCH;
        }
        return new ScopeMatch(true, 100 + bestLevel, "CATEGORY_LVL_" + bestLevel);
    }

    private AudienceMatch matchAudience(ProductVisibilityRule rule, ProductVisibilityContext ctx) {
        return matchAudienceCriteria(
                rule.getIncludedAgencyIds(),
                rule.getIncludedCustomerIds(),
                rule.getBusinessRegionIds(),
                rule.getLegacyProvinceCodes(),
                rule.getCurrentProvinceCodes(),
                rule.getCustomerChannels(),
                rule.getRankLevels(),
                rule.getCustomerGroupIds(),
                ctx
        );
    }

    private AudienceMatch matchAudienceCriteria(
            Set<Long> includedAgencyIds,
            Set<Long> includedCustomerIds,
            String businessRegionIds,
            String legacyProvinceCodes,
            String currentProvinceCodes,
            String customerChannels,
            String rankLevels,
            String customerGroupIds,
            ProductVisibilityContext ctx
    ) {
        boolean hasDirectAgencies = includedAgencyIds != null && !includedAgencyIds.isEmpty();
        boolean hasDirectCustomers = includedCustomerIds != null && !includedCustomerIds.isEmpty();
        boolean hasDirect = hasDirectAgencies || hasDirectCustomers;

        boolean directAgencyHit = ctx.getAgencyId() != null && includedAgencyIds != null && includedAgencyIds.contains(ctx.getAgencyId());
        boolean directCustomerHit = ctx.getCustomerId() != null && includedCustomerIds != null && includedCustomerIds.contains(ctx.getCustomerId());
        // Điểm Ưu tiên 1: Đại lý (+1), Khách hàng (+1), Cả hai (+2), Không có (0)
        int directPriority = (directAgencyHit ? 1 : 0) + (directCustomerHit ? 1 : 0);

        // Evaluate 5 condition filter groups
        int configuredFilters = 0;
        int matchedConditions = 0;
        boolean allFiltersMatch = true;

        if (hasText(businessRegionIds)) {
            configuredFilters++;
            if (ctx.getBusinessRegionId() != null
                    && splitSet(businessRegionIds).contains(String.valueOf(ctx.getBusinessRegionId()))) {
                matchedConditions++;
            } else {
                allFiltersMatch = false;
            }
        }

        if (hasText(legacyProvinceCodes)) {
            configuredFilters++;
            if (matchesProvinceToken(legacyProvinceCodes, ctx.getLegacyProvinceCode(), ctx.getLegacyProvinceName())) {
                matchedConditions++;
            } else {
                allFiltersMatch = false;
            }
        }

        if (hasText(currentProvinceCodes)) {
            configuredFilters++;
            if (matchesProvinceToken(currentProvinceCodes, ctx.getCurrentProvinceCode(), ctx.getCurrentProvinceName())) {
                matchedConditions++;
            } else {
                allFiltersMatch = false;
            }
        }

        if (hasText(customerChannels)) {
            configuredFilters++;
            if (ctx.getCustomerChannel() != null
                    && splitUpperSet(customerChannels).contains(ctx.getCustomerChannel().toUpperCase())) {
                matchedConditions++;
            } else {
                allFiltersMatch = false;
            }
        }

        boolean hasRankOrGroup = hasText(rankLevels) || hasText(customerGroupIds);
        if (hasRankOrGroup) {
            configuredFilters++;
            boolean rankHit = hasText(rankLevels) && ctx.getRankLevel() != null
                    && splitUpperSet(rankLevels).contains(ctx.getRankLevel().toUpperCase());
            boolean groupHit = hasText(customerGroupIds) && ctx.getCustomerGroupId() != null
                    && splitSet(customerGroupIds).contains(String.valueOf(ctx.getCustomerGroupId()));
            if (rankHit || groupHit) {
                matchedConditions++;
            } else {
                allFiltersMatch = false;
            }
        }

        boolean filterHit = configuredFilters > 0 && allFiltersMatch;

        // If neither direct target nor any filter configured => applies to ALL audiences
        if (!hasDirect && configuredFilters == 0) {
            return new AudienceMatch(true, 0, 0, "ALL_AUDIENCE");
        }
        // If only direct targets configured
        if (hasDirect && configuredFilters == 0) {
            if (directPriority > 0) {
                return new AudienceMatch(true, directPriority, 0,
                        directPriority == 2 ? "DIRECT_AGENCY" : "DIRECT_CUSTOMER");
            }
            return AudienceMatch.NO_MATCH;
        }
        // If only condition filters configured
        if (!hasDirect) {
            if (filterHit) {
                return new AudienceMatch(true, 0, matchedConditions, "CONDITION_FILTER");
            }
            return AudienceMatch.NO_MATCH;
        }
        // Both direct targets AND condition filters configured: match if either direct target hits OR all filters match
        if (directPriority > 0 || filterHit) {
            return new AudienceMatch(true, directPriority, filterHit ? matchedConditions : 0,
                    directPriority > 0 ? "DIRECT_AND_OR_FILTER" : "CONDITION_FILTER");
        }
        return AudienceMatch.NO_MATCH;
    }

    private boolean matchesProvinceToken(String configuredCsv, String code, String name) {
        Set<String> tokens = splitUpperSet(configuredCsv);
        if (code != null && tokens.contains(code.trim().toUpperCase())) {
            return true;
        }
        if (name != null) {
            String normName = ProductVisibilityContextResolver.normalizeProvince(name).toUpperCase();
            for (String token : tokens) {
                if (ProductVisibilityContextResolver.normalizeProvince(token).toUpperCase().equals(normName)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean isDefaultProductVisible(Product product, String channel) {
        if (product.getStatus() != null && !"ACTIVE".equalsIgnoreCase(product.getStatus())) {
            return false;
        }
        if ("APP".equalsIgnoreCase(channel)) {
            return product.getIsAppVisible() == null || product.getIsAppVisible();
        }
        return product.getIsWebVisible() == null || product.getIsWebVisible();
    }

    private Map<Long, Category> buildCategoryMap() {
        return categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, c -> c, (a, b) -> a));
    }

    // ─────────────────────────── Mapping Helpers ───────────────────────────

    private ProductVisibilityRuleDTO toDTO(ProductVisibilityRule rule) {
        ProductVisibilityRuleDTO dto = new ProductVisibilityRuleDTO();
        dto.setId(rule.getId());
        dto.setName(rule.getName());
        dto.setDescription(rule.getDescription());
        dto.setAction(rule.getAction().name());
        dto.setChannel(rule.getChannel().name());
        dto.setScopeType(rule.getScopeType().name());
        dto.setActive(rule.isActive());
        dto.setStartDate(rule.getStartDate());
        dto.setEndDate(rule.getEndDate());
        dto.setCustomerChannels(splitList(rule.getCustomerChannels()));
        dto.setRankLevels(splitList(rule.getRankLevels()));
        dto.setCustomerGroupIds(splitLongList(rule.getCustomerGroupIds()));
        dto.setBusinessRegionIds(splitLongList(rule.getBusinessRegionIds()));
        dto.setLegacyProvinceCodes(splitList(rule.getLegacyProvinceCodes()));
        dto.setCurrentProvinceCodes(splitList(rule.getCurrentProvinceCodes()));
        dto.setProductIds(new ArrayList<>(rule.getProductIds()));
        dto.setCategoryIds(new ArrayList<>(rule.getCategoryIds()));
        dto.setIncludedAgencyIds(new ArrayList<>(rule.getIncludedAgencyIds()));
        dto.setIncludedCustomerIds(new ArrayList<>(rule.getIncludedCustomerIds()));
        dto.setCreatedBy(rule.getCreatedBy());
        dto.setCreatedAt(rule.getCreatedAt());
        dto.setUpdatedAt(rule.getUpdatedAt());

        if (!rule.getProductIds().isEmpty()) {
            for (Product p : productRepository.findAllById(rule.getProductIds())) {
                dto.getProducts().add(new ProductVisibilityRuleDTO.IdNameDTO(p.getId(), p.getProductCode(), p.getName()));
            }
        }
        if (!rule.getCategoryIds().isEmpty()) {
            for (Category c : categoryRepository.findAllById(rule.getCategoryIds())) {
                dto.getCategories().add(new ProductVisibilityRuleDTO.IdNameDTO(c.getId(), "LVL-" + c.getLevel(), c.getName()));
            }
        }
        if (!rule.getIncludedAgencyIds().isEmpty()) {
            for (Agency a : agencyRepository.findAllById(rule.getIncludedAgencyIds())) {
                dto.getAgencies().add(new ProductVisibilityRuleDTO.IdNameDTO(a.getId(), a.getCode(), a.getName()));
            }
        }
        if (!rule.getIncludedCustomerIds().isEmpty()) {
            for (Customer c : customerRepository.findAllById(rule.getIncludedCustomerIds())) {
                String label = c.getOrganizationName() != null ? c.getOrganizationName() : c.getReceiverName();
                dto.getCustomers().add(new ProductVisibilityRuleDTO.IdNameDTO(c.getId(), c.getReceiverPhone(), label));
            }
        }
        return dto;
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static Set<String> splitSet(String csv) {
        if (!hasText(csv)) return Set.of();
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    private static Set<String> splitUpperSet(String csv) {
        if (!hasText(csv)) return Set.of();
        return Arrays.stream(csv.split(","))
                .map(s -> s.trim().toUpperCase())
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toSet());
    }

    private static List<String> splitList(String csv) {
        if (!hasText(csv)) return new ArrayList<>();
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private static List<Long> splitLongList(String csv) {
        if (!hasText(csv)) return new ArrayList<>();
        List<Long> out = new ArrayList<>();
        for (String s : csv.split(",")) {
            String trimmed = s.trim();
            if (!trimmed.isEmpty()) {
                try {
                    out.add(Long.parseLong(trimmed));
                } catch (NumberFormatException ignored) {}
            }
        }
        return out;
    }

    private static String joinStrings(List<String> list) {
        if (list == null || list.isEmpty()) return null;
        String joined = list.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }

    private static String joinLongs(List<Long> list) {
        if (list == null || list.isEmpty()) return null;
        String joined = list.stream()
                .filter(Objects::nonNull)
                .map(String::valueOf)
                .collect(Collectors.joining(","));
        return joined.isEmpty() ? null : joined;
    }

    // ─────────────────────────── Internal Records ───────────────────────────

    public static class ScopeMatch {
        static final ScopeMatch NO_MATCH = new ScopeMatch(false, -1, "");
        final boolean matched;
        final int scopeRank;
        final String label;

        ScopeMatch(boolean matched, int scopeRank, String label) {
            this.matched = matched;
            this.scopeRank = scopeRank;
            this.label = label;
        }
    }

    public static class AudienceMatch {
        static final AudienceMatch NO_MATCH = new AudienceMatch(false, 0, 0, "");
        final boolean matched;
        final int directPriority;
        final int matchedConditionCount;
        final String label;

        AudienceMatch(boolean matched, int directPriority, int matchedConditionCount, String label) {
            this.matched = matched;
            this.directPriority = directPriority;
            this.matchedConditionCount = matchedConditionCount;
            this.label = label;
        }
    }

    public static class MatchedRule {
        public final ProductVisibilityRule rule;
        public final int directPriority;
        public final int scopeRank;
        public final int matchedConditionCount;
        public final LocalDateTime effectiveStart;
        public final String reason;

        public MatchedRule(ProductVisibilityRule rule, int directPriority, int scopeRank,
                           int matchedConditionCount, LocalDateTime effectiveStart, String reason) {
            this.rule = rule;
            this.directPriority = directPriority;
            this.scopeRank = scopeRank;
            this.matchedConditionCount = matchedConditionCount;
            this.effectiveStart = effectiveStart;
            this.reason = reason;
        }
    }

    public static class EvaluationOutcome {
        public final boolean visible;
        public final MatchedRule winningMatch;
        public final List<MatchedRule> sortedMatches;

        public EvaluationOutcome(boolean visible, MatchedRule winningMatch, List<MatchedRule> sortedMatches) {
            this.visible = visible;
            this.winningMatch = winningMatch;
            this.sortedMatches = sortedMatches;
        }
    }
}

