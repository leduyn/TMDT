package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.dto.CustomerRankHistoryDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.RankingSettingDTO;
import com.anhtin.tmdt.backend.modules.credit.entity.CustomerRankHistory;
import com.anhtin.tmdt.backend.modules.credit.entity.RankChangeSource;
import com.anhtin.tmdt.backend.modules.credit.entity.RankingSetting;
import com.anhtin.tmdt.backend.modules.credit.repository.CustomerRankHistoryRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.DebtTransactionRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.RankingSettingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class CustomerRankingService {

    @Autowired
    private RankingSettingRepository rankingSettingRepository;

    @Autowired
    private CustomerRankHistoryRepository rankHistoryRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private DebtTransactionRepository debtTransactionRepository;

    private static final List<RankTier> RANK_TIERS = List.of(
            new RankTier("TT", "Thiên Thạch", 5_000_000_000.0, 13),
            new RankTier("HN3", "Hồng Ngọc III", 4_200_000_000.0, 12),
            new RankTier("HN2", "Hồng Ngọc II", 3_600_000_000.0, 11),
            new RankTier("HN1", "Hồng Ngọc I", 3_000_000_000.0, 10),
            new RankTier("NB3", "Ngọc Bích III", 2_400_000_000.0, 9),
            new RankTier("NB2", "Ngọc Bích II", 1_800_000_000.0, 8),
            new RankTier("NB1", "Ngọc Bích I", 1_200_000_000.0, 7),
            new RankTier("HP3", "Hổ Phách III", 1_000_000_000.0, 6),
            new RankTier("HP2", "Hổ Phách II", 800_000_000.0, 5),
            new RankTier("HP1", "Hổ Phách I", 500_000_000.0, 4),
            new RankTier("TA3", "Thạch Anh III", 300_000_000.0, 3),
            new RankTier("TA2", "Thạch Anh II", 150_000_000.0, 2),
            new RankTier("TA1", "Thạch Anh I", 0.0, 1)
    );

    @Transactional(readOnly = true)
    public RankingSettingDTO getRankingSetting() {
        RankingSetting setting = rankingSettingRepository.findById(1L).orElseGet(() -> {
            RankingSetting s = new RankingSetting();
            s.setId(1L);
            s.setAppliedPeriodMonths(3);
            s.setNextPeriodMonths(3);
            return rankingSettingRepository.save(s);
        });
        return RankingSettingDTO.fromEntity(setting);
    }

    public RankingSettingDTO updateNextPeriodMonths(int nextMonths) {
        if (nextMonths <= 0) {
            throw new RuntimeException("Kỳ xét cấp bậc phải >= 1 tháng");
        }
        RankingSetting setting = rankingSettingRepository.findById(1L).orElseGet(() -> {
            RankingSetting s = new RankingSetting();
            s.setId(1L);
            s.setAppliedPeriodMonths(3);
            return s;
        });
        setting.setNextPeriodMonths(nextMonths);
        RankingSetting saved = rankingSettingRepository.save(setting);
        return RankingSettingDTO.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<CustomerRankHistoryDTO> getAllRankHistories() {
        return rankHistoryRepository.findAll().stream()
                .map(CustomerRankHistoryDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CustomerRankHistoryDTO> getRankHistoriesByAgency(Long agencyId) {
        return rankHistoryRepository.findByAgencyIdOrderByChangedAtDesc(agencyId).stream()
                .map(CustomerRankHistoryDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * Chạy định kỳ lúc 23:00 ngày cuối mỗi kỳ [n] tháng để xét tăng cấp bậc [BR-CN-CB-005]
     */
    public void evaluateAllRanks(boolean isYearEnd) {
        List<Agency> agencies = agencyRepository.findAll();
        LocalDateTime now = LocalDateTime.now();

        for (Agency agency : agencies) {
            if (agency.getType() != AgencyType.WHOLESALE) continue; // Chỉ xét Khách bán Sỉ

            double periodRevenue = calculateCurrentPeriodRevenue(agency.getId());
            RankTier eligibleTier = determineEligibleTier(periodRevenue);

            // Chỉ thực hiện tăng cấp bậc, không thực hiện giảm cấp bậc [BR-CN-CB-008]
            String currentRank = agency.getNickname(); // Lưu cấp bậc ở nickname hoặc trường cấp bậc
            int currentLevel = getRankLevel(currentRank);

            if (eligibleTier.level > currentLevel) {
                // Tăng cấp bậc
                agency.setNickname(eligibleTier.code);
                agencyRepository.save(agency);

                CustomerRankHistory h = new CustomerRankHistory();
                h.setAgency(agency);
                h.setAgencyCode(agency.getCode());
                h.setAgencyName(agency.getName());
                h.setOldRank(currentRank != null ? currentRank : "TA1");
                h.setNewRank(eligibleTier.code);
                h.setRevenueEvaluated(periodRevenue);
                h.setSource(isYearEnd ? RankChangeSource.YEAR_END_RESET : RankChangeSource.REACH_REVENUE);
                h.setNote(String.format("Xét cấp bậc định kỳ: DT xét = %,.0f đ", periodRevenue));
                h.setChangedAt(now);
                rankHistoryRepository.save(h);
            }
        }

        // Nếu là cuối kỳ, cập nhật kỳ đang áp dụng thành kỳ kế tiếp
        RankingSetting setting = rankingSettingRepository.findById(1L).orElse(null);
        if (setting != null && setting.getNextPeriodMonths() != null) {
            setting.setAppliedPeriodMonths(setting.getNextPeriodMonths());
            rankingSettingRepository.save(setting);
        }
    }

    /**
     * Xử lý đổi loại Khách hàng: Sỉ <-> Lẻ [BR-CN-CKH-004..005]
     */
    public void handleCustomerTypeChange(Agency agency, AgencyType newType, String reason) {
        String oldRank = agency.getNickname();
        String newRank;

        if (newType == AgencyType.RETAIL) {
            newRank = "CXH"; // Chưa xếp hạng [BR-CN-CKH-004]
        } else {
            newRank = "TA1"; // Thạch Anh I [BR-CN-CKH-005]
        }

        agency.setNickname(newRank);
        agencyRepository.save(agency);

        CustomerRankHistory h = new CustomerRankHistory();
        h.setAgency(agency);
        h.setAgencyCode(agency.getCode());
        h.setAgencyName(agency.getName());
        h.setOldRank(oldRank);
        h.setNewRank(newRank);
        h.setRevenueEvaluated(0.0);
        h.setSource(RankChangeSource.TYPE_CHANGE);
        h.setNote("Đổi loại khách hàng: " + reason);
        h.setChangedAt(LocalDateTime.now());
        rankHistoryRepository.save(h);
    }

    private double calculateCurrentPeriodRevenue(Long agencyId) {
        // Tổng doanh thu từ các giao dịch CONFIRMED có affects_revenue == INCREASE trừ DECREASE của agency
        return 0.0; // Hook với query DT thực tế
    }

    private RankTier determineEligibleTier(double revenue) {
        for (RankTier tier : RANK_TIERS) {
            if (revenue >= tier.minRevenue) {
                return tier;
            }
        }
        return RANK_TIERS.get(RANK_TIERS.size() - 1);
    }

    private int getRankLevel(String code) {
        if (code == null) return 1;
        for (RankTier tier : RANK_TIERS) {
            if (tier.code.equalsIgnoreCase(code.trim()) || tier.name.equalsIgnoreCase(code.trim())) {
                return tier.level;
            }
        }
        return 1;
    }

    private static class RankTier {
        String code;
        String name;
        double minRevenue;
        int level;

        RankTier(String code, String name, double minRevenue, int level) {
            this.code = code;
            this.name = name;
            this.minRevenue = minRevenue;
            this.level = level;
        }
    }
}

