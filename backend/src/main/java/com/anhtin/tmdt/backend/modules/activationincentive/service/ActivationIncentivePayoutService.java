package com.anhtin.tmdt.backend.modules.activationincentive.service;

import com.anhtin.tmdt.backend.modules.activationincentive.dto.*;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.*;
import com.anhtin.tmdt.backend.modules.activationincentive.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ActivationIncentivePayoutService {

    @Autowired
    private ActivationIncentiveParticipantRepository participantRepository;

    @Autowired
    private ActivationIncentiveLedgerEntryRepository ledgerEntryRepository;

    /**
     * Lấy thống kê tổng hợp KPI của chương trình (Header Stats).
     */
    public ProgramSummaryStatsDTO getProgramSummaryStats(Long programId) {
        List<ActivationIncentiveParticipant> list = participantRepository.findByProgramId(programId);

        ProgramSummaryStatsDTO stats = new ProgramSummaryStatsDTO();
        stats.setTotalParticipants(list.size());

        long achieved = list.stream()
                .filter(p -> p.getProcessingStatus() == ProcessingStatus.PENDING_PAYOUT || p.getProcessingStatus() == ProcessingStatus.PAID)
                .count();
        stats.setTotalAchieved(achieved);

        long orders = list.stream().mapToLong(ActivationIncentiveParticipant::getParticipatingOrders).sum();
        stats.setTotalOrders(orders);

        double rev = list.stream().mapToDouble(ActivationIncentiveParticipant::getAccumulatedRevenue).sum();
        stats.setTotalAccumulatedRevenue(rev);

        double est = list.stream().mapToDouble(ActivationIncentiveParticipant::getEstimatedReward).sum();
        stats.setTotalEstimatedReward(est);

        double eligible = list.stream().mapToDouble(ActivationIncentiveParticipant::getEligibleReward).sum();
        stats.setTotalEligibleReward(eligible);

        double paid = list.stream()
                .filter(p -> p.getProcessingStatus() == ProcessingStatus.PAID)
                .mapToDouble(ActivationIncentiveParticipant::getEligibleReward)
                .sum();
        stats.setTotalPaidReward(paid);

        double pending = list.stream()
                .filter(p -> p.getProcessingStatus() == ProcessingStatus.PENDING_PAYOUT)
                .mapToDouble(ActivationIncentiveParticipant::getEligibleReward)
                .sum();
        stats.setTotalPendingReward(pending);

        return stats;
    }

    /**
     * Tìm kiếm và phân trang danh sách kết quả khách hàng tham gia.
     */
    public Page<ParticipantStatsDTO> searchParticipants(
            Long programId,
            ProcessingStatus processingStatus,
            ValidityStatus validityStatus,
            String search,
            Pageable pageable
    ) {
        return participantRepository.searchParticipants(programId, processingStatus, validityStatus, search, pageable)
                .map(this::toParticipantStatsDTO);
    }

    /**
     * Lấy chi tiết lịch sử đơn hàng & biến động doanh thu của một khách hàng.
     */
    public ParticipantDetailDTO getParticipantDetail(Long participantId) {
        ActivationIncentiveParticipant p = participantRepository.findById(participantId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy thông tin tham gia ID: " + participantId));

        List<ActivationIncentiveLedgerEntry> entries = ledgerEntryRepository.findByParticipantIdOrderByEntryDateAsc(participantId);

        ParticipantDetailDTO dto = new ParticipantDetailDTO();
        dto.setParticipant(toParticipantStatsDTO(p));
        dto.setLedgerEntries(entries.stream().map(e -> {
            ParticipantDetailDTO.LedgerItemDTO item = new ParticipantDetailDTO.LedgerItemDTO();
            item.setId(e.getId());
            item.setEntryDate(e.getEntryDate());
            item.setType(e.getType());
            item.setTypeLabel(e.getType() == IncentiveLedgerType.ORDER ? "Đơn hàng" :
                    (e.getType() == IncentiveLedgerType.RETURN ? "Trả hàng/Hủy đơn" :
                    (e.getType() == IncentiveLedgerType.DEBT_INCREASE ? "Tăng công nợ" : "Giảm công nợ")));
            item.setOrderId(e.getOrderId());
            item.setOrderCode(e.getOrderCode());
            item.setDebtTransactionId(e.getDebtTransactionId());
            item.setDebtCode(e.getDebtCode());
            item.setAmount(e.getAmount());
            item.setAccumulatedRevenueSnapshot(e.getAccumulatedRevenueSnapshot());
            item.setBuyerCode(e.getBuyerCode());
            item.setBuyerName(e.getBuyerName());
            item.setNote(e.getNote());
            return item;
        }).collect(Collectors.toList()));

        return dto;
    }

    /**
     * Xác nhận chi ưu đãi (đơn lẻ hoặc hàng loạt).
     * Chỉ áp dụng cho các dòng ở trạng thái Chờ chi (PENDING_PAYOUT).
     */
    @Transactional
    public int confirmPayout(List<Long> participantIds, Long operatorUserId) {
        if (participantIds == null || participantIds.isEmpty()) return 0;

        List<ActivationIncentiveParticipant> list = participantRepository.findAllById(participantIds);
        LocalDateTime now = LocalDateTime.now();
        int count = 0;

        for (ActivationIncentiveParticipant p : list) {
            if (p.getProcessingStatus() == ProcessingStatus.PENDING_PAYOUT) {
                p.setProcessingStatus(ProcessingStatus.PAID);
                p.setValidityStatus(ValidityStatus.EXPIRED); // Chuyển sang Hết hiệu lực khi đã chi
                p.setPayoutConfirmedAt(now);
                p.setPayoutConfirmedBy(operatorUserId);
                p.setUpdatedAt(now);
                participantRepository.save(p);
                count++;
            }
        }

        return count;
    }

    /**
     * Xuất dữ liệu ra file CSV theo chuẩn tiếng Việt UTF-8.
     */
    public String exportToCsv(Long programId, ProcessingStatus processingStatus, ValidityStatus validityStatus, String search) {
        List<ActivationIncentiveParticipant> list = participantRepository.searchParticipants(
                programId, processingStatus, validityStatus, search, Pageable.unpaged()
        ).getContent();

        StringBuilder sb = new StringBuilder();
        sb.append("STT,Mã KH,Tên KH,Ngày bắt đầu xét,Ngày kết thúc xét,Số ngày xét,Số đơn tham gia,Tỷ lệ ưu đãi (%),DT tích lũy (đ),Ưu đãi tạm tính (đ),Ưu đãi được hưởng (đ),Trạng thái áp dụng,Trạng thái xử lý,Ngày xác nhận chi\n");

        int stt = 1;
        for (ActivationIncentiveParticipant p : list) {
            sb.append(stt++).append(",");
            sb.append(escapeCsv(p.getAgency() != null ? p.getAgency().getCode() : "")).append(",");
            sb.append(escapeCsv(p.getAgency() != null ? p.getAgency().getName() : "")).append(",");
            sb.append(p.getStartDate()).append(",");
            sb.append(p.getEndDate()).append(",");
            sb.append(p.getEvaluationDays()).append(",");
            sb.append(p.getParticipatingOrders()).append("/").append(p.getMinOrders()).append(",");
            sb.append(p.getRewardRate()).append(",");
            sb.append(String.format("%.0f", p.getAccumulatedRevenue())).append(",");
            sb.append(String.format("%.0f", p.getEstimatedReward())).append(",");
            sb.append(String.format("%.0f", p.getEligibleReward())).append(",");
            sb.append(p.getValidityStatus() == ValidityStatus.ACTIVE ? "Còn hiệu lực" : "Hết hiệu lực").append(",");
            sb.append(getProcessingStatusLabel(p.getProcessingStatus())).append(",");
            sb.append(p.getPayoutConfirmedAt() != null ? p.getPayoutConfirmedAt().toString() : "-").append("\n");
        }

        return sb.toString();
    }

    private String getProcessingStatusLabel(ProcessingStatus s) {
        if (s == null) return "-";
        return switch (s) {
            case ACCUMULATING -> "Đang tích lũy";
            case PENDING_PAYOUT -> "Chờ chi";
            case PAID -> "Đã chi";
            case FAILED -> "Không đạt";
        };
    }

    private String escapeCsv(String str) {
        if (str == null) return "";
        if (str.contains(",") || str.contains("\"") || str.contains("\n")) {
            return "\"" + str.replace("\"", "\"\"") + "\"";
        }
        return str;
    }

    private ParticipantStatsDTO toParticipantStatsDTO(ActivationIncentiveParticipant p) {
        ParticipantStatsDTO dto = new ParticipantStatsDTO();
        dto.setId(p.getId());
        dto.setAgencyId(p.getAgency() != null ? p.getAgency().getId() : null);
        dto.setAgencyCode(p.getAgency() != null ? p.getAgency().getCode() : null);
        dto.setAgencyName(p.getAgency() != null ? p.getAgency().getName() : null);
        dto.setStartDate(p.getStartDate());
        dto.setEndDate(p.getEndDate());
        dto.setEvaluationDays(p.getEvaluationDays());
        dto.setParticipatingOrders(p.getParticipatingOrders());
        dto.setMinOrders(p.getMinOrders());
        dto.setRewardRate(p.getRewardRate());
        dto.setAccumulatedRevenue(p.getAccumulatedRevenue());
        dto.setEstimatedReward(p.getEstimatedReward());
        dto.setEligibleReward(p.getEligibleReward());
        dto.setValidityStatus(p.getValidityStatus());
        dto.setProcessingStatus(p.getProcessingStatus());
        dto.setPayoutConfirmedAt(p.getPayoutConfirmedAt());
        return dto;
    }
}
