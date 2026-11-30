package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.credit.dto.CreditPolicyConfigDTO;
import com.anhtin.tmdt.backend.modules.credit.entity.CreditPolicyConfig;
import com.anhtin.tmdt.backend.modules.credit.repository.CreditPolicyConfigRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class CreditPolicyService {

    @Autowired
    private CreditPolicyConfigRepository creditPolicyConfigRepository;

    @Transactional(readOnly = true)
    public CreditPolicyConfig getEffectivePolicy() {
        return creditPolicyConfigRepository.findByPolicyKey("DEFAULT")
                .or(() -> creditPolicyConfigRepository.findFirstByIsActiveTrue())
                .orElseGet(() -> {
                    CreditPolicyConfig defaultPolicy = new CreditPolicyConfig();
                    defaultPolicy.setPolicyKey("DEFAULT");
                    defaultPolicy.setPolicyName("Chính sách công nợ chuẩn");
                    defaultPolicy.setDailyOverdueInterestRate(0.0004);
                    defaultPolicy.setGracePeriodDays(2);
                    defaultPolicy.setDefaultDebtTermDays(30);
                    defaultPolicy.setPendingOrderHoldTimeoutHours(2);
                    defaultPolicy.setAcoinConversionRate(100000.0);
                    defaultPolicy.setIsActive(true);
                    defaultPolicy.setUpdatedAt(LocalDateTime.now());
                    defaultPolicy.setUpdatedBy("SYSTEM");
                    return defaultPolicy;
                });
    }

    @Transactional(readOnly = true)
    public CreditPolicyConfigDTO getPolicyDTO() {
        return CreditPolicyConfigDTO.from(getEffectivePolicy());
    }

    @Transactional
    public CreditPolicyConfigDTO updatePolicy(CreditPolicyConfigDTO request, String updatedBy) {
        CreditPolicyConfig policy = creditPolicyConfigRepository.findByPolicyKey("DEFAULT")
                .orElseGet(() -> {
                    CreditPolicyConfig newPolicy = new CreditPolicyConfig();
                    newPolicy.setPolicyKey("DEFAULT");
                    return newPolicy;
                });

        if (request.getPolicyName() != null) policy.setPolicyName(request.getPolicyName());
        if (request.getDailyOverdueInterestRate() != null && request.getDailyOverdueInterestRate() >= 0) {
            policy.setDailyOverdueInterestRate(request.getDailyOverdueInterestRate());
        }
        if (request.getGracePeriodDays() != null && request.getGracePeriodDays() >= 0) {
            policy.setGracePeriodDays(request.getGracePeriodDays());
        }
        if (request.getDefaultDebtTermDays() != null && request.getDefaultDebtTermDays() >= 0) {
            policy.setDefaultDebtTermDays(request.getDefaultDebtTermDays());
        }
        if (request.getPendingOrderHoldTimeoutHours() != null && request.getPendingOrderHoldTimeoutHours() > 0) {
            policy.setPendingOrderHoldTimeoutHours(request.getPendingOrderHoldTimeoutHours());
        }
        if (request.getAcoinConversionRate() != null && request.getAcoinConversionRate() > 0) {
            policy.setAcoinConversionRate(request.getAcoinConversionRate());
        }
        if (request.getIsActive() != null) {
            policy.setIsActive(request.getIsActive());
        }
        policy.setUpdatedAt(LocalDateTime.now());
        policy.setUpdatedBy(updatedBy != null ? updatedBy : "Admin");

        CreditPolicyConfig saved = creditPolicyConfigRepository.save(policy);
        return CreditPolicyConfigDTO.from(saved);
    }
}
