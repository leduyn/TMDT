package com.anhtin.tmdt.backend.modules.activationincentive.service;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.*;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.*;
import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@SuppressWarnings("null")
public class ActivationIncentiveEvaluationService {

    @Autowired
    private ActivationIncentiveProgramRepository programRepository;

    @Autowired
    private ActivationIncentiveParticipantRepository participantRepository;

    @Autowired
    private ActivationIncentiveLedgerEntryRepository ledgerEntryRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    /**
     * Tính toán giá trị ưu đãi theo công thức:
     * - Nếu có mức trần: Min(Max(0, Doanh thu * tỷ lệ), Mức trần)
     * - Nếu không trần: Max(0, Doanh thu * tỷ lệ)
     * - Làm tròn số học theo quy tắc 0.5: >= 0.5 lên 1, < 0.5 về 0.
     */
    public double calculateReward(double revenue, double rewardRatePercent, Double maxRewardAmount) {
        if (revenue <= 0 || rewardRatePercent <= 0) return 0.0;

        double raw = revenue * (rewardRatePercent / 100.0);
        if (maxRewardAmount != null && maxRewardAmount > 0) {
            raw = Math.min(raw, maxRewardAmount);
        }

        // Quy tắc làm tròn số học (Round half up)
        return (double) Math.round(raw);
    }

    /**
     * Đánh giá và ghi nhận Đại lý vào chương trình Ưu đãi kích hoạt phù hợp.
     * Áp dụng quy tắc:
     * 1. Chỉ áp dụng cho Khách bán Sỉ (WHOLESALE).
     * 2. Chỉ tham gia DUY NHẤT 1 LẦN trong đời.
     * 3. Giải quyết xung đột nhiều chương trình:
     *    - Tỉnh thành trước, Vùng KD sau
     *    - Tỷ lệ ưu đãi cao hơn
     *    - Số ngày xét [n] cao hơn
     *    - Số lượng đơn hàng [m] nhỏ hơn
     */
    @Transactional
    public Optional<ActivationIncentiveParticipant> evaluateAndEnrollAgency(Long agencyId) {
        if (agencyId == null) return Optional.empty();

        // 1. Kiểm tra đã tham gia chưa (chặn tham gia lần 2)
        if (participantRepository.existsByAgencyId(agencyId)) {
            return Optional.empty();
        }

        Agency agency = agencyRepository.findById(agencyId).orElse(null);
        if (agency == null || agency.getType() != AgencyType.WHOLESALE) {
            return Optional.empty();
        }

        // 2. Tìm các chương trình đang chạy (RUNNING)
        List<ActivationIncentiveProgram> runningPrograms = programRepository.findRunningPrograms();
        if (runningPrograms.isEmpty()) return Optional.empty();

        String agencyProvince = agency.getOldProvinceName();

        // Lọc các chương trình thỏa mãn phạm vi áp dụng và không bị loại trừ
        List<ActivationIncentiveProgram> eligiblePrograms = runningPrograms.stream()
                .filter(p -> {
                    // Kiểm tra loại trừ
                    if (p.getExcludedAgencyIds() != null && p.getExcludedAgencyIds().contains(agencyId)) {
                        return false;
                    }
                    boolean matchesProvince = p.getProvinceNames() == null || p.getProvinceNames().isEmpty()
                            || (agencyProvince != null && p.getProvinceNames().contains(agencyProvince));
                    // Nếu không giới hạn tỉnh và không giới hạn vùng -> áp dụng tất cả
                    return matchesProvince;
                })
                .sorted(getProgramPriorityComparator(agencyProvince))
                .toList();

        if (eligiblePrograms.isEmpty()) return Optional.empty();

        ActivationIncentiveProgram chosen = eligiblePrograms.get(0);

        // Khởi tạo lượt xét cố định [n] ngày cho đại lý
        LocalDate today = LocalDate.now();
        LocalDate endDate = today.plusDays(chosen.getEvaluationDays() - 1);

        ActivationIncentiveParticipant participant = new ActivationIncentiveParticipant();
        participant.setProgram(chosen);
        participant.setAgency(agency);
        participant.setStartDate(today);
        participant.setEndDate(endDate);
        participant.setEvaluationDays(chosen.getEvaluationDays());
        participant.setMinOrders(chosen.getMinOrders());
        participant.setRewardRate(chosen.getRewardRate());
        participant.setMaxRewardAmount(chosen.getMaxRewardAmount());
        participant.setParticipatingOrders(0);
        participant.setAccumulatedRevenue(0.0);
        participant.setEstimatedReward(0.0);
        participant.setEligibleReward(0.0);
        participant.setValidityStatus(ValidityStatus.ACTIVE);
        participant.setProcessingStatus(ProcessingStatus.ACCUMULATING);

        ActivationIncentiveParticipant saved = participantRepository.save(participant);

        return Optional.of(saved);
    }

    /**
     * Ghi nhận đơn hàng hoặc biến động công nợ vào lượt xét đang tích lũy của Đại lý.
     */
    @Transactional
    public void recordTransaction(
            Long agencyId,
            IncentiveLedgerType type,
            double amount,
            Long orderId,
            String orderCode,
            Long debtTransactionId,
            String debtCode,
            String buyerCode,
            String buyerName,
            String note
    ) {
        if (agencyId == null) return;

        // Tìm lượt xét của đại lý
        Optional<ActivationIncentiveParticipant> opt = participantRepository.findByAgencyId(agencyId);
        if (opt.isEmpty()) {
            // Thử tự động kích hoạt nếu chưa tham gia
            opt = evaluateAndEnrollAgency(agencyId);
            if (opt.isEmpty()) return;
        }

        ActivationIncentiveParticipant participant = opt.get();

        // Chỉ tích lũy khi đang ở trạng thái ACCUMULATING và nằm trong khoảng [startDate, endDate]
        if (participant.getProcessingStatus() != ProcessingStatus.ACCUMULATING) {
            return;
        }

        // Chống trùng lặp giao dịch cùng đơn hàng và cùng loại
        if (orderId != null && ledgerEntryRepository.existsByOrderIdAndType(orderId, type)) {
            return;
        }

        LocalDate today = LocalDate.now();
        if (today.isBefore(participant.getStartDate()) || today.isAfter(participant.getEndDate())) {
            return;
        }

        // Cập nhật số đơn nếu là đơn Tôi bán hoặc Trả hàng
        if (type == IncentiveLedgerType.ORDER) {
            participant.setParticipatingOrders(participant.getParticipatingOrders() + 1);
        } else if (type == IncentiveLedgerType.RETURN) {
            participant.setParticipatingOrders(Math.max(0, participant.getParticipatingOrders() - 1));
        }

        // Cập nhật doanh thu tích lũy (+ hoặc -)
        double newRevenue = participant.getAccumulatedRevenue() + amount;
        participant.setAccumulatedRevenue(newRevenue);

        // Tính ưu đãi tạm tính
        double est = calculateReward(newRevenue, participant.getRewardRate(), participant.getMaxRewardAmount());
        participant.setEstimatedReward(est);
        participant.setUpdatedAt(LocalDateTime.now());

        participantRepository.save(participant);

        // Lưu vào sổ chi tiết phát sinh
        ActivationIncentiveLedgerEntry entry = new ActivationIncentiveLedgerEntry();
        entry.setParticipant(participant);
        entry.setAgency(participant.getAgency());
        entry.setEntryDate(LocalDateTime.now());
        entry.setType(type);
        entry.setOrderId(orderId);
        entry.setOrderCode(orderCode);
        entry.setDebtTransactionId(debtTransactionId);
        entry.setDebtCode(debtCode);
        entry.setAmount(amount);
        entry.setAccumulatedRevenueSnapshot(newRevenue);
        entry.setBuyerCode(buyerCode);
        entry.setBuyerName(buyerName);
        entry.setNote(note);

        ledgerEntryRepository.save(entry);
    }

    public Optional<ActivationIncentiveParticipant> getParticipantByAgencyId(Long agencyId) {
        return participantRepository.findByAgencyId(agencyId);
    }

    /**
     * Comparator giải quyết xung đột khi đại lý thỏa nhiều chương trình:
     * 1. Ưu tiên xét theo Tỉnh thành trước (có chứa province), Vùng KD sau
     * 2. Tỷ lệ ưu đãi cao hơn
     * 3. Số ngày xét [n] cao hơn
     * 4. Số lượng đơn hàng [m] nhỏ hơn
     */
    private Comparator<ActivationIncentiveProgram> getProgramPriorityComparator(String agencyProvince) {
        return (p1, p2) -> {
            boolean p1HasProvince = agencyProvince != null && p1.getProvinceNames() != null && p1.getProvinceNames().contains(agencyProvince);
            boolean p2HasProvince = agencyProvince != null && p2.getProvinceNames() != null && p2.getProvinceNames().contains(agencyProvince);

            if (p1HasProvince && !p2HasProvince) return -1;
            if (!p1HasProvince && p2HasProvince) return 1;

            // Tỷ lệ ưu đãi cao hơn
            int rateCompare = Double.compare(p2.getRewardRate(), p1.getRewardRate());
            if (rateCompare != 0) return rateCompare;

            // Số ngày xét [n] cao hơn
            int daysCompare = Integer.compare(p2.getEvaluationDays(), p1.getEvaluationDays());
            if (daysCompare != 0) return daysCompare;

            // Số lượng đơn hàng [m] nhỏ hơn
            return Integer.compare(p1.getMinOrders(), p2.getMinOrders());
        };
    }
}
