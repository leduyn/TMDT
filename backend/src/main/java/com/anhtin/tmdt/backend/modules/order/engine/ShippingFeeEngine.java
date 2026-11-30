package com.anhtin.tmdt.backend.modules.order.engine;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.order.entity.ShippingFeeSetting;
import com.anhtin.tmdt.backend.modules.order.entity.ShippingRefundPolicy;
import com.anhtin.tmdt.backend.modules.order.repository.ShippingFeeSettingRepository;
import com.anhtin.tmdt.backend.modules.order.repository.ShippingRefundPolicyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class ShippingFeeEngine {

    @Autowired
    private ShippingFeeSettingRepository shippingFeeSettingRepository;

    @Autowired
    private ShippingRefundPolicyRepository shippingRefundPolicyRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private com.anhtin.tmdt.backend.modules.credit.repository.CustomerRankHistoryRepository customerRankHistoryRepository;

    public static class ShippingCalculationResult {
        private Double shippingFee = 0.0;
        private Double refundAmount = 0.0;
        private Long refundPolicyId;
        private String refundNote;
        private boolean isRefundEligible = false;

        public Double getShippingFee() { return shippingFee; }
        public void setShippingFee(Double shippingFee) { this.shippingFee = shippingFee; }
        public Double getRefundAmount() { return refundAmount; }
        public void setRefundAmount(Double refundAmount) { this.refundAmount = refundAmount; }
        public Long getRefundPolicyId() { return refundPolicyId; }
        public void setRefundPolicyId(Long refundPolicyId) { this.refundPolicyId = refundPolicyId; }
        public String getRefundNote() { return refundNote; }
        public void setRefundNote(String refundNote) { this.refundNote = refundNote; }
        public boolean isRefundEligible() { return isRefundEligible; }
        public void setRefundEligible(boolean refundEligible) { isRefundEligible = refundEligible; }
    }

    /**
     * Lấy mức phí giao hàng hệ thống hiện hành
     */
    public Double getCurrentShippingFee() {
        return shippingFeeSettingRepository.findCurrentSetting()
                .map(ShippingFeeSetting::getFeeAmount)
                .orElse(0.0);
    }

    /**
     * Tìm chính sách hoàn phí tối ưu theo thuật toán ưu tiên 3 cấp:
     * 1. Giá trị từ thấp nhất (minOrderValue ASC)
     * 2. Đối tượng Cấp bậc ưu tiên hơn Tất cả (targetRank != 'ALL')
     * 3. Ngày áp dụng gần nhất (effectiveFrom DESC)
     */
    public ShippingRefundPolicy resolveBestRefundPolicy(
            String customerRank,
            Double qualifyingOrderValue,
            String orderSource
    ) {
        if (qualifyingOrderValue == null) qualifyingOrderValue = 0.0;
        final double finalQualifyingValue = qualifyingOrderValue;
        final boolean isApp = "APP".equalsIgnoreCase(orderSource);
        String targetRank = customerRank != null ? customerRank : "ALL";

        LocalDateTime now = LocalDateTime.now();
        List<ShippingRefundPolicy> activePolicies = shippingRefundPolicyRepository.findActivePoliciesForRank(targetRank, now);

        // Lọc theo kênh App/CMS và giá trị đơn hàng tối thiểu
        List<ShippingRefundPolicy> matched = activePolicies.stream()
                .filter(p -> {
                    if (isApp) {
                        return Boolean.TRUE.equals(p.getAppEnabled()) &&
                               (p.getMinOrderValueApp() == null || finalQualifyingValue >= p.getMinOrderValueApp());
                    } else {
                        return Boolean.TRUE.equals(p.getCmsEnabled()) &&
                               (p.getMinOrderValueCms() == null || finalQualifyingValue >= p.getMinOrderValueCms());
                    }
                })
                .collect(Collectors.toList());

        if (matched.isEmpty()) {
            return null;
        }

        // Sắp xếp phân xử ưu tiên
        matched.sort((p1, p2) -> {
            double v1 = isApp ? (p1.getMinOrderValueApp() != null ? p1.getMinOrderValueApp() : 0.0)
                              : (p1.getMinOrderValueCms() != null ? p1.getMinOrderValueCms() : 0.0);
            double v2 = isApp ? (p2.getMinOrderValueApp() != null ? p2.getMinOrderValueApp() : 0.0)
                              : (p2.getMinOrderValueCms() != null ? p2.getMinOrderValueCms() : 0.0);

            // 1. Min order value lowest first
            int cmpValue = Double.compare(v1, v2);
            if (cmpValue != 0) return cmpValue;

            // 2. Specific rank > ALL
            boolean p1Specific = !"ALL".equalsIgnoreCase(p1.getTargetRank());
            boolean p2Specific = !"ALL".equalsIgnoreCase(p2.getTargetRank());
            if (p1Specific != p2Specific) {
                return p1Specific ? -1 : 1;
            }

            // 3. Most recent effective date first (DESC)
            return p2.getEffectiveFrom().compareTo(p1.getEffectiveFrom());
        });

        return matched.get(0);
    }

    /**
     * Tính toán Phí giao hàng và Hoàn phí cho đơn hàng
     */
    public ShippingCalculationResult calculateShippingAndRefund(
            Long agencyId,
            Double qualifyingOrderValue,
            String orderSource,
            Boolean isCmsShippingFeeSupported
    ) {
        ShippingCalculationResult result = new ShippingCalculationResult();
        double fee = getCurrentShippingFee();
        result.setShippingFee(fee);

        if (fee <= 0) {
            // Phí = 0: không tính và không hoàn
            return result;
        }

        String customerRank = "ALL";
        if (agencyId != null) {
            customerRank = customerRankHistoryRepository.findByAgencyIdOrderByChangedAtDesc(agencyId).stream()
                    .findFirst()
                    .map(com.anhtin.tmdt.backend.modules.credit.entity.CustomerRankHistory::getNewRank)
                    .orElse("CHUA_XEP_HANG");
        }

        ShippingRefundPolicy bestPolicy = resolveBestRefundPolicy(customerRank, qualifyingOrderValue, orderSource);

        if (bestPolicy != null) {
            // Thỏa điều kiện hoàn phí
            result.setRefundEligible(true);
            result.setRefundAmount(fee);
            result.setRefundPolicyId(bestPolicy.getId());
            boolean isApp = "APP".equalsIgnoreCase(orderSource);
            result.setRefundNote(isApp ? bestPolicy.getRefundNoteApp() : bestPolicy.getRefundNoteCms());
        } else if (!"APP".equalsIgnoreCase(orderSource) && Boolean.TRUE.equals(isCmsShippingFeeSupported)) {
            // Không thỏa hoàn phí nhưng CMS có bấm hỗ trợ phí giao hàng
            result.setRefundEligible(false);
            result.setRefundAmount(fee);
            result.setRefundNote("Hỗ trợ phí giao hàng");
        }

        return result;
    }
}
