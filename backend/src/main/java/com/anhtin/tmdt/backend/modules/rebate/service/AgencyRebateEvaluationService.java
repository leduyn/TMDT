package com.anhtin.tmdt.backend.modules.rebate.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyRanking;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRankingRepository;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.order.entity.OrderItem;
import com.anhtin.tmdt.backend.modules.order.repository.OrderRepository;
import com.anhtin.tmdt.backend.modules.product.entity.Product;
import com.anhtin.tmdt.backend.modules.rebate.dto.EligibleCalculationResult;
import com.anhtin.tmdt.backend.modules.rebate.entity.*;
import com.anhtin.tmdt.backend.modules.rebate.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AgencyRebateEvaluationService {

    private final AgencyRebateProgramRepository programRepository;
    private final AgencyRebateTierRepository tierRepository;
    private final AgencyRebateParticipantRepository participantRepository;
    private final AgencyRebateLedgerEntryRepository ledgerEntryRepository;
    private final AgencyRebateProductExclusionRepository exclusionRepository;
    private final AgencyRankingRepository agencyRankingRepository;
    private final OrderRepository orderRepository;
    private final ObjectMapper objectMapper;

    private static final List<String> ELIGIBLE_ORDER_STATUSES = Arrays.asList(
            "DELIVERING", "SHIPPING", "DELIVERED", "COMPLETED"
    );

    /**
     * Đồng bộ lại toàn bộ đơn hàng đang giao / đã giao / hoàn tất nằm trong thời gian hiệu lực của chương trình.
     * Hàm idempotent: đơn nào đã ghi nhận ORDER sẽ tự động bỏ qua.
     */
    @Transactional
    public Map<String, Object> syncHistoricalOrdersForProgram(Long programId) {
        AgencyRebateProgram program = programRepository.findById(programId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy chương trình chiết khấu #" + programId));

        List<Order> orders = orderRepository.findEligibleAgencyOrdersInPeriod(
                ELIGIBLE_ORDER_STATUSES,
                program.getStartDate(),
                program.getEndDate()
        );

        int syncedCount = 0;
        int skippedCount = 0;

        for (Order order : orders) {
            try {
                boolean recorded = recordOrderForProgram(order, program, true);
                if (recorded) {
                    syncedCount++;
                } else {
                    skippedCount++;
                }
            } catch (Exception ex) {
                log.error("Lỗi đồng bộ đơn #{} vào chương trình #{}: {}", order.getId(), programId, ex.getMessage(), ex);
                skippedCount++;
            }
        }

        // Tái tính toán mốc và chiết khấu cho tất cả đại lý đang tham gia chương trình
        List<AgencyRebateParticipant> participants = participantRepository.findByProgramId(programId);
        for (AgencyRebateParticipant p : participants) {
            calculateParticipantTierAndRebate(p, program);
            p.setUpdatedAt(LocalDateTime.now());
            participantRepository.save(p);
        }

        log.info("Đồng bộ đơn hàng cho chương trình [{}]: quét {} đơn, ghi nhận mới {}, bỏ qua {}",
                program.getCode(), orders.size(), syncedCount, skippedCount);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("scannedOrders", orders.size());
        result.put("syncedOrders", syncedCount);
        result.put("skippedOrders", skippedCount);
        return result;
    }

    /**
     * Ghi nhận tích lũy chiết khấu cho đơn hàng khi đơn chuyển sang DELIVERING (đã ghi nhận công nợ).
     */
    @Transactional
    public void recordOrderDelivering(Order order) {
        if (order == null || order.getAgency() == null) {
            return;
        }

        LocalDateTime orderDate = order.getOrderDate() != null ? order.getOrderDate() : LocalDateTime.now();

        // 1. Tìm các chương trình chiết khấu đang chạy trong thời điểm này
        List<AgencyRebateProgram> runningPrograms = programRepository.findRunningPrograms(orderDate);
        if (runningPrograms.isEmpty()) {
            return;
        }

        for (AgencyRebateProgram program : runningPrograms) {
            try {
                recordOrderForProgram(order, program, false);
            } catch (Exception ex) {
                log.error("Lỗi khi xử lý chiết khấu cho đơn #{} và chương trình #{}: {}", order.getId(), program.getId(), ex.getMessage(), ex);
            }
        }
    }

    private boolean recordOrderForProgram(Order order, AgencyRebateProgram program, boolean useOrderDate) {
        if (order == null || order.getAgency() == null) {
            return false;
        }
        Agency agency = order.getAgency();

        // 1. Kiểm tra bộ lọc đối tượng đại lý
        if (!isAgencyEligible(agency, program.getAudienceFilter())) {
            return false;
        }

        // 2. Kiểm tra xem đơn hàng đã được ghi nhận trong chương trình này chưa (không tự tạo participant rỗng)
        Optional<AgencyRebateParticipant> existingParticipant =
                participantRepository.findByProgramIdAndAgencyId(program.getId(), agency.getId());
        if (existingParticipant.isPresent()) {
            boolean alreadyRecorded = ledgerEntryRepository.existsByParticipantIdAndOrderIdAndTransactionType(
                    existingParticipant.get().getId(),
                    order.getId(),
                    RebateTransactionType.ORDER
            );
            if (alreadyRecorded) {
                return false;
            }
        }

        // 3. Bóc tách sản phẩm, loại trừ sản phẩm không hưởng hoa hồng
        List<AgencyRebateProductExclusion> exclusions = exclusionRepository.findByProgramId(program.getId());
        EligibleCalculationResult calc = calculateEligibleOrder(order, exclusions);

        // Nếu đơn không có sản phẩm nào hợp lệ -> bỏ qua
        if (calc.getEligibleAmount() <= 0 && calc.getEligibleQuantity() <= 0) {
            log.info("Đơn hàng #{} không có sản phẩm hợp lệ hưởng chiết khấu cho chương trình [{}]", order.getId(), program.getCode());
            return false;
        }

        // 4. Cập nhật thành tích của đại lý
        AgencyRebateParticipant participant = existingParticipant.orElseGet(() -> getOrCreateParticipant(program, agency));

        AgencyRebateLedgerEntry entry = new AgencyRebateLedgerEntry();
        entry.setParticipant(participant);
        entry.setOrder(order);
        entry.setOrderCode(order.getOrderCode() != null ? order.getOrderCode() : String.valueOf(order.getId()));
        entry.setEntryDate(useOrderDate && order.getOrderDate() != null ? order.getOrderDate() : LocalDateTime.now());
        entry.setTransactionType(RebateTransactionType.ORDER);
        entry.setOrderGrossAmount(order.getTotalAmount() != null ? order.getTotalAmount() : 0.0);
        entry.setEligibleAmount(calc.getEligibleAmount());
        entry.setEligibleQuantity(calc.getEligibleQuantity());
        entry.setExcludedAmount(calc.getExcludedAmount());
        entry.setExcludedItemsDetail(calc.getExcludedDetailJson());
        entry.setBuyerCode(order.getCustomer() != null ? order.getCustomer().getCustomerCode() : null);
        entry.setBuyerName(order.getCustomer() != null ?
                (order.getCustomer().getOrganizationName() != null ? order.getCustomer().getOrganizationName() : order.getCustomer().getReceiverName()) : null);
        entry.setNote(useOrderDate
                ? "Đồng bộ đơn hàng #" + order.getId() + " (" + order.getStatus() + ")"
                : "Đơn hàng #" + order.getId() + " ghi nhận công nợ");
        ledgerEntryRepository.save(entry);

        // Tăng lũy kế
        participant.setEligibleRevenue(participant.getEligibleRevenue() + calc.getEligibleAmount());
        participant.setEligibleQuantity(participant.getEligibleQuantity() + calc.getEligibleQuantity());
        participant.setOrderCount(participant.getOrderCount() + 1);

        // Tái tính toán mốc và số tiền chiết khấu
        calculateParticipantTierAndRebate(participant, program);
        participant.setUpdatedAt(LocalDateTime.now());
        participantRepository.save(participant);

        log.info("Ghi nhận chiết khấu thành công: Agency #{} - Đơn #{} - Doanh thu hợp lệ: {}đ - Mốc: {}",
                agency.getId(), order.getId(), calc.getEligibleAmount(),
                participant.getCurrentTier() != null ? participant.getCurrentTier().getTierLabel() : "Chưa đạt");
        return true;
    }

    /**
     * Hoàn tác tích lũy chiết khấu khi đơn hàng bị hủy hoặc trả hàng sau khi đã giao/nợ.
     */
    @Transactional
    public void revertOrderCancellation(Order order) {
        if (order == null || order.getAgency() == null) return;

        Agency agency = order.getAgency();
        List<AgencyRebateParticipant> participants = participantRepository.findActiveByAgencyId(agency.getId());

        for (AgencyRebateParticipant participant : participants) {
            try {
                // Kiểm tra xem đơn này đã từng được cộng ORDER chưa
                boolean hasOrderEntry = ledgerEntryRepository.existsByParticipantIdAndOrderIdAndTransactionType(
                        participant.getId(), order.getId(), RebateTransactionType.ORDER);
                boolean alreadyReturned = ledgerEntryRepository.existsByParticipantIdAndOrderIdAndTransactionType(
                        participant.getId(), order.getId(), RebateTransactionType.RETURN);

                if (!hasOrderEntry || alreadyReturned) {
                    continue;
                }

                // Lấy lại chi tiết entry ORDER đã ghi
                List<AgencyRebateLedgerEntry> entries = ledgerEntryRepository.findByParticipantIdOrderByEntryDateDesc(participant.getId());
                AgencyRebateLedgerEntry originalEntry = entries.stream()
                        .filter(e -> e.getOrder() != null && Objects.equals(e.getOrder().getId(), order.getId()) && e.getTransactionType() == RebateTransactionType.ORDER)
                        .findFirst()
                        .orElse(null);

                if (originalEntry == null) continue;

                // Tạo entry RETURN với số âm
                AgencyRebateLedgerEntry returnEntry = new AgencyRebateLedgerEntry();
                returnEntry.setParticipant(participant);
                returnEntry.setOrder(order);
                returnEntry.setOrderCode(originalEntry.getOrderCode());
                returnEntry.setEntryDate(LocalDateTime.now());
                returnEntry.setTransactionType(RebateTransactionType.RETURN);
                returnEntry.setOrderGrossAmount(-originalEntry.getOrderGrossAmount());
                returnEntry.setEligibleAmount(-originalEntry.getEligibleAmount());
                returnEntry.setEligibleQuantity(-originalEntry.getEligibleQuantity());
                returnEntry.setExcludedAmount(-originalEntry.getExcludedAmount());
                returnEntry.setExcludedItemsDetail(originalEntry.getExcludedItemsDetail());
                returnEntry.setBuyerCode(originalEntry.getBuyerCode());
                returnEntry.setBuyerName(originalEntry.getBuyerName());
                returnEntry.setNote("Hoàn tác chiết khấu do Hủy/Trả đơn hàng #" + order.getId());
                ledgerEntryRepository.save(returnEntry);

                // Giảm lũy kế
                participant.setEligibleRevenue(Math.max(0.0, participant.getEligibleRevenue() - originalEntry.getEligibleAmount()));
                participant.setEligibleQuantity(Math.max(0, participant.getEligibleQuantity() - originalEntry.getEligibleQuantity()));
                participant.setOrderCount(Math.max(0, participant.getOrderCount() - 1));

                // Tái tính toán mốc
                calculateParticipantTierAndRebate(participant, participant.getProgram());
                participant.setUpdatedAt(LocalDateTime.now());
                participantRepository.save(participant);

                log.info("Hoàn tác chiết khấu: Agency #{} - Đơn #{} - Trừ DT hợp lệ: {}đ",
                        agency.getId(), order.getId(), originalEntry.getEligibleAmount());

            } catch (Exception ex) {
                log.error("Lỗi hoàn tác chiết khấu đơn #{}: {}", order.getId(), ex.getMessage(), ex);
            }
        }
    }

    /**
     * Bóc tách các dòng sản phẩm của đơn hàng, lọc bỏ các sản phẩm không hưởng chiết khấu.
     */
    public EligibleCalculationResult calculateEligibleOrder(Order order, List<AgencyRebateProductExclusion> exclusions) {
        if (order.getItems() == null || order.getItems().isEmpty()) {
            return new EligibleCalculationResult(0.0, 0, 0.0, null);
        }

        double eligibleAmount = 0.0;
        int eligibleQuantity = 0;
        double excludedAmount = 0.0;
        List<Map<String, Object>> excludedDetails = new ArrayList<>();

        Set<Long> excludedProductIds = new HashSet<>();
        Set<Long> excludedCategoryIds = new HashSet<>();
        Set<Long> excludedBrandIds = new HashSet<>();

        if (exclusions != null) {
            for (AgencyRebateProductExclusion ex : exclusions) {
                if (ex.getExclusionType() == RebateExclusionType.PRODUCT) {
                    excludedProductIds.add(ex.getTargetId());
                } else if (ex.getExclusionType() == RebateExclusionType.CATEGORY) {
                    excludedCategoryIds.add(ex.getTargetId());
                } else if (ex.getExclusionType() == RebateExclusionType.BRAND) {
                    excludedBrandIds.add(ex.getTargetId());
                }
            }
        }

        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            double itemPrice = item.getAdjustedPrice() != null ? item.getAdjustedPrice() : (item.getPrice() != null ? item.getPrice() : 0.0);
            int itemQty = item.getQuantity() != null ? item.getQuantity() : 0;
            double itemTotal = itemPrice * itemQty;

            boolean isExcluded = false;
            String reason = null;

            if (product != null) {
                // 1. Kiểm tra cờ commission_eligible trên sản phẩm
                if (Boolean.FALSE.equals(product.getCommissionEligible())) {
                    isExcluded = true;
                    reason = "Sản phẩm đánh dấu không tính hoa hồng";
                }
                // 2. Kiểm tra danh sách loại trừ theo sản phẩm
                else if (excludedProductIds.contains(product.getId())) {
                    isExcluded = true;
                    reason = "Sản phẩm thuộc danh sách loại trừ của chương trình";
                }
                // 3. Kiểm tra danh mục loại trừ
                else if (product.getCategory() != null && excludedCategoryIds.contains(product.getCategory().getId())) {
                    isExcluded = true;
                    reason = "Danh mục sản phẩm [" + product.getCategory().getName() + "] bị loại trừ";
                }
                // 4. Kiểm tra thương hiệu loại trừ
                else if (product.getBrand() != null && excludedBrandIds.contains(product.getBrand().getId())) {
                    isExcluded = true;
                    reason = "Thương hiệu [" + product.getBrand().getName() + "] bị loại trừ";
                }
            }

            if (isExcluded) {
                excludedAmount += itemTotal;
                Map<String, Object> map = new HashMap<>();
                map.put("productId", product != null ? product.getId() : null);
                map.put("productName", product != null ? product.getName() : "Không xác định");
                map.put("quantity", itemQty);
                map.put("amount", itemTotal);
                map.put("reason", reason);
                excludedDetails.add(map);
            } else {
                eligibleAmount += itemTotal;
                eligibleQuantity += itemQty;
            }
        }

        String json = null;
        if (!excludedDetails.isEmpty()) {
            try {
                json = objectMapper.writeValueAsString(excludedDetails);
            } catch (Exception ignored) {}
        }

        return new EligibleCalculationResult(eligibleAmount, eligibleQuantity, excludedAmount, json);
    }

    /**
     * Tái tính toán mốc đạt được và số tiền chiết khấu tạm tính cho đại lý.
     */
    public void calculateParticipantTierAndRebate(AgencyRebateParticipant participant, AgencyRebateProgram program) {
        List<AgencyRebateTier> tiers = tierRepository.findByProgramIdOrderByTierIndexAsc(program.getId());
        if (tiers.isEmpty()) {
            participant.setCurrentTier(null);
            participant.setCurrentRebateRate(0.0);
            participant.setEstimatedRebateAmount(0.0);
            return;
        }

        double metricValue = program.getTargetMetric() == RebateTargetMetric.REVENUE
                ? participant.getEligibleRevenue()
                : (double) participant.getEligibleQuantity();

        if (program.getCalculationMethod() == RebateCalculationMethod.HIGHEST_TIER_FULL) {
            // Mốc cao nhất nhân toàn bộ
            AgencyRebateTier highestTier = null;
            for (AgencyRebateTier tier : tiers) {
                if (metricValue >= tier.getMinThreshold()) {
                    if (tier.getMaxThreshold() == null || metricValue <= tier.getMaxThreshold()) {
                        highestTier = tier;
                    } else if (highestTier == null || tier.getMinThreshold() > highestTier.getMinThreshold()) {
                        highestTier = tier;
                    }
                }
            }

            participant.setCurrentTier(highestTier);
            if (highestTier != null) {
                participant.setCurrentRebateRate(highestTier.getRewardRate());
                double reward = 0.0;
                if (program.getRebateType() == RebateType.PERCENTAGE) {
                    reward = participant.getEligibleRevenue() * (highestTier.getRewardRate() / 100.0);
                } else {
                    reward = participant.getEligibleQuantity() * highestTier.getRewardRate();
                }
                reward += (highestTier.getBonusFixedAmount() != null ? highestTier.getBonusFixedAmount() : 0.0);
                participant.setEstimatedRebateAmount(Math.max(0.0, reward));
            } else {
                participant.setCurrentRebateRate(0.0);
                participant.setEstimatedRebateAmount(0.0);
            }

        } else {
            // Lũy tiến từng phần
            double totalReward = 0.0;
            AgencyRebateTier currentReachedTier = null;

            for (AgencyRebateTier tier : tiers) {
                if (metricValue < tier.getMinThreshold()) {
                    break;
                }
                currentReachedTier = tier;
                double bucketMax = tier.getMaxThreshold() != null ? Math.min(metricValue, tier.getMaxThreshold()) : metricValue;
                double bucketValue = bucketMax - tier.getMinThreshold();
                if (bucketValue > 0) {
                    if (program.getRebateType() == RebateType.PERCENTAGE) {
                        totalReward += bucketValue * (tier.getRewardRate() / 100.0);
                    } else {
                        totalReward += bucketValue * tier.getRewardRate();
                    }
                    totalReward += (tier.getBonusFixedAmount() != null ? tier.getBonusFixedAmount() : 0.0);
                }
            }

            participant.setCurrentTier(currentReachedTier);
            participant.setCurrentRebateRate(currentReachedTier != null ? currentReachedTier.getRewardRate() : 0.0);
            participant.setEstimatedRebateAmount(Math.max(0.0, totalReward));
        }
    }

    /**
     * Kiểm tra đại lý có thỏa mãn bộ lọc đối tượng hay không.
     */
    public boolean isAgencyEligible(Agency agency, AgencyRebateAudienceFilter filter) {
        if (filter == null) {
            return true;
        }

        // 1. Kiểm tra danh sách loại trừ cụ thể (Blacklist)
        if (filter.getExcludedAgencyIds() != null && !filter.getExcludedAgencyIds().isBlank()) {
            Set<String> excluded = parseCommaSeparated(filter.getExcludedAgencyIds());
            if (excluded.contains(String.valueOf(agency.getId()))) {
                return false;
            }
        }

        // 2. Kiểm tra danh sách chỉ định cụ thể (Whitelist)
        if (filter.getSpecificAgencyIds() != null && !filter.getSpecificAgencyIds().isBlank()) {
            Set<String> specific = parseCommaSeparated(filter.getSpecificAgencyIds());
            return specific.contains(String.valueOf(agency.getId()));
        }

        // 3. Kiểm tra Loại đại lý (WHOLESALE, RETAIL)
        if (filter.getAgencyTypes() != null && !"ALL".equalsIgnoreCase(filter.getAgencyTypes())) {
            Set<String> types = parseCommaSeparated(filter.getAgencyTypes());
            String agencyType = agency.getType() != null ? agency.getType().name() : "";
            if (!types.contains(agencyType)) {
                return false;
            }
        }

        // 4. Kiểm tra Cấp bậc / Hạng thành viên (Rank Level)
        if (filter.getRankLevels() != null && !"ALL".equalsIgnoreCase(filter.getRankLevels())) {
            Set<String> ranks = parseCommaSeparated(filter.getRankLevels());
            String agencyRank = agencyRankingRepository.findFirstByAgencyIdOrderByYearDescMonthDesc(agency.getId())
                    .map(AgencyRanking::getRankLevel)
                    .orElse("BRONZE");
            if (!ranks.contains(agencyRank.toUpperCase())) {
                return false;
            }
        }

        // 5. Kiểm tra Tỉnh thành (danh mục 63 tỉnh)
        if (filter.getProvinces() != null && !"ALL".equalsIgnoreCase(filter.getProvinces())) {
            Set<String> provinces = parseCommaSeparated(filter.getProvinces());
            String agencyProvince = agency.getOldProvinceName() != null ? agency.getOldProvinceName().trim() : "";
            if (agencyProvince.isEmpty() || !provinces.contains(agencyProvince)) {
                return false;
            }
        }

        return true;
    }

    private AgencyRebateParticipant getOrCreateParticipant(AgencyRebateProgram program, Agency agency) {
        return participantRepository.findByProgramIdAndAgencyId(program.getId(), agency.getId())
                .orElseGet(() -> {
                    AgencyRebateParticipant p = new AgencyRebateParticipant();
                    p.setProgram(program);
                    p.setAgency(agency);
                    p.setEligibleRevenue(0.0);
                    p.setEligibleQuantity(0);
                    p.setOrderCount(0);
                    p.setCurrentRebateRate(0.0);
                    p.setEstimatedRebateAmount(0.0);
                    p.setStatus(RebateParticipantStatus.IN_PROGRESS);
                    return participantRepository.save(p);
                });
    }

    private Set<String> parseCommaSeparated(String text) {
        if (text == null || text.isBlank()) return Collections.emptySet();
        Set<String> set = new HashSet<>();
        for (String item : text.split(",")) {
            String trimmed = item.trim();
            if (!trimmed.isEmpty()) {
                set.add(trimmed);
            }
        }
        return set;
    }
}
