package com.anhtin.tmdt.backend.modules.order.engine;

import com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt;
import com.anhtin.tmdt.backend.modules.credit.entity.AgentCredit;
import com.anhtin.tmdt.backend.modules.credit.entity.CreditPolicyConfig;
import com.anhtin.tmdt.backend.modules.credit.repository.AgencyDebtRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.AgentCreditRepository;
import com.anhtin.tmdt.backend.modules.credit.service.CreditPolicyService;
import com.anhtin.tmdt.backend.modules.credit.service.DebtSettlementEngine;
import com.anhtin.tmdt.backend.modules.order.entity.OrderStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Component
public class OrderCreditCheckEngine {

    @Autowired
    private DebtSettlementEngine debtSettlementEngine;

    @Autowired
    private AgentCreditRepository agentCreditRepository;

    @Autowired
    private AgencyDebtRepository agencyDebtRepository;

    @Autowired
    private CreditPolicyService creditPolicyService;

    public static class CreditCheckResult {
        private Double hmkd = 0.0;
        private Double nqh = 0.0;
        private Integer khn = 0;
        private Double gtdh = 0.0;
        private Double overLimitAmount = 0.0;
        private Double requiredPaymentAmount = 0.0;

        private String primaryCase = "Thỏa điều kiện";
        private String blockingReasons;
        private OrderStatus suggestedStatus = OrderStatus.CONFIRMED;
        private boolean canConfirmDirectlyFromDraft = true;

        public Double getHmkd() { return hmkd; }
        public void setHmkd(Double hmkd) { this.hmkd = hmkd; }
        public Double getNqh() { return nqh; }
        public void setNqh(Double nqh) { this.nqh = nqh; }
        public Integer getKhn() { return khn; }
        public void setKhn(Integer khn) { this.khn = khn; }
        public Double getGtdh() { return gtdh; }
        public void setGtdh(Double gtdh) { this.gtdh = gtdh; }
        public Double getOverLimitAmount() { return overLimitAmount; }
        public void setOverLimitAmount(Double overLimitAmount) { this.overLimitAmount = overLimitAmount; }
        public Double getRequiredPaymentAmount() { return requiredPaymentAmount; }
        public void setRequiredPaymentAmount(Double requiredPaymentAmount) { this.requiredPaymentAmount = requiredPaymentAmount; }
        public String getPrimaryCase() { return primaryCase; }
        public void setPrimaryCase(String primaryCase) { this.primaryCase = primaryCase; }
        public String getBlockingReasons() { return blockingReasons; }
        public void setBlockingReasons(String blockingReasons) { this.blockingReasons = blockingReasons; }
        public OrderStatus getSuggestedStatus() { return suggestedStatus; }
        public void setSuggestedStatus(OrderStatus suggestedStatus) { this.suggestedStatus = suggestedStatus; }
        public boolean isCanConfirmDirectlyFromDraft() { return canConfirmDirectlyFromDraft; }
        public void setCanConfirmDirectlyFromDraft(boolean canConfirmDirectlyFromDraft) { this.canConfirmDirectlyFromDraft = canConfirmDirectlyFromDraft; }
    }

    /**
     * Kiểm tra Bộ điều kiện (2.2) và tình trạng công nợ theo đặc tả V10
     */
    public CreditCheckResult checkCreditForOrder(
            Long agencyId,
            Long customerId,
            Double grandTotal,
            boolean isCmsOrder,
            boolean isShippingFeeSupported
    ) {
        return checkCreditForOrder(agencyId, customerId, grandTotal, isCmsOrder, isShippingFeeSupported, null);
    }

    public CreditCheckResult checkCreditForOrder(
            Long agencyId,
            Long customerId,
            Double grandTotal,
            boolean isCmsOrder,
            boolean isShippingFeeSupported,
            Long excludeOrderId
    ) {
        CreditCheckResult result = new CreditCheckResult();
        if (grandTotal == null) grandTotal = 0.0;
        result.setGtdh(grandTotal);

        if (agencyId == null) {
            return result;
        }

        // 1. Lấy HMKD hiện tại (loại trừ đơn hàng đang kiểm tra nếu là đơn hàng đã tồn tại)
        double hmkd = debtSettlementEngine.calculateHMKD(agencyId, excludeOrderId);
        result.setHmkd(hmkd);

        // 2. Lấy Nợ quá hạn (NQH) hiện tại có xét thời gian ân hạn (Grace Period)
        CreditPolicyConfig policy = creditPolicyService.getEffectivePolicy();
        int graceDays = (policy != null && policy.getGracePeriodDays() != null) ? policy.getGracePeriodDays() : 0;
        LocalDateTime now = LocalDateTime.now();
        List<AgencyDebt> debts = agencyDebtRepository.findByAgencyIdOrderByRecordingDateDesc(agencyId);
        double nqh = debts.stream()
                .filter(d -> d.getRemainingToCollect() != null && d.getRemainingToCollect() > 0)
                .filter(d -> d.getDueDate() != null && d.getDueDate().plusDays(graceDays).isBefore(now))
                .mapToDouble(AgencyDebt::getRemainingToCollect)
                .sum();
        result.setNqh(nqh);

        // 3. Lấy Kỳ hạn nợ (KHN)
        AgentCredit credit = agentCreditRepository.findByAgencyId(agencyId).orElse(null);
        int khn = (credit != null && credit.getDebtTermDays() != null) ? credit.getDebtTermDays() : 0;
        result.setKhn(khn);

        // Tính phần vượt HMKD nếu có
        double overLimit = Math.max(0.0, grandTotal - hmkd);
        result.setOverLimitAmount(overLimit);

        List<String> reasons = new ArrayList<>();

        // 4. Ma trận phân loại 6 trường hợp theo tài liệu V10
        if (nqh > 0) {
            // (1) NQH > 0
            if (hmkd >= grandTotal) {
                // (1.1) HMKD >= GTĐH
                result.setPrimaryCase("Nợ quá hạn");
                reasons.add("Nợ quá hạn");
                result.setRequiredPaymentAmount(nqh);
            } else {
                // (1.2) HMKD < GTĐH
                result.setPrimaryCase("Nợ quá hạn");
                reasons.add("Nợ quá hạn");
                reasons.add("Vượt hạn mức khả dụng");
                result.setRequiredPaymentAmount(Math.max(nqh, overLimit));
            }
            result.setSuggestedStatus(OrderStatus.PENDING_CONFIRMATION);
            result.setCanConfirmDirectlyFromDraft(false);
        } else {
            // (2) NQH = 0
            if (khn == 0) {
                // (2.1) KHN = 0
                if (hmkd < grandTotal) {
                    // (2.1.1) HMKD < GTĐH
                    result.setPrimaryCase("Kỳ hạn nợ = 0");
                    reasons.add("Kỳ hạn nợ = 0");
                    result.setRequiredPaymentAmount(overLimit);
                    result.setSuggestedStatus(OrderStatus.PENDING_CONFIRMATION);
                    result.setCanConfirmDirectlyFromDraft(false);
                } else {
                    // (2.1.2) HMKD >= GTĐH
                    result.setPrimaryCase("Thỏa điều kiện");
                    result.setRequiredPaymentAmount(0.0);
                    result.setSuggestedStatus(OrderStatus.CONFIRMED);
                    result.setCanConfirmDirectlyFromDraft(true);
                }
            } else {
                // (2.2) KHN > 0
                if (hmkd < grandTotal) {
                    // (2.2.1) HMKD < GTĐH
                    result.setPrimaryCase("Vượt hạn mức khả dụng");
                    reasons.add("Vượt hạn mức khả dụng");
                    result.setRequiredPaymentAmount(overLimit);
                    result.setSuggestedStatus(OrderStatus.PENDING_CONFIRMATION);
                    result.setCanConfirmDirectlyFromDraft(false);
                } else {
                    // (2.2.2) HMKD >= GTĐH
                    result.setPrimaryCase("Thỏa điều kiện");
                    result.setRequiredPaymentAmount(0.0);
                    result.setSuggestedStatus(OrderStatus.CONFIRMED);
                    result.setCanConfirmDirectlyFromDraft(true);
                }
            }
        }

        // 5. Nếu là đơn CMS và có hỗ trợ phí giao hàng
        if (isCmsOrder && isShippingFeeSupported) {
            reasons.add("Hỗ trợ phí giao hàng");
            if ("Thỏa điều kiện".equals(result.getPrimaryCase())) {
                result.setPrimaryCase("Hỗ trợ phí giao hàng");
            }
            // Có hỗ trợ phí giao hàng thì không được chuyển thẳng sang CONFIRMED từ DRAFT
            result.setCanConfirmDirectlyFromDraft(false);
        }

        result.setBlockingReasons(reasons.isEmpty() ? null : String.join("; ", reasons));

        // Nếu là đơn CMS tạo mới thì luôn xuất phát từ DRAFT
        if (isCmsOrder) {
            result.setSuggestedStatus(OrderStatus.DRAFT);
        }

        return result;
    }
}

