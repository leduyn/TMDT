package com.anhtin.tmdt.backend.modules.credit.service;

import com.anhtin.tmdt.backend.modules.credit.entity.CreditLedger;
import com.anhtin.tmdt.backend.modules.credit.entity.OverdueDebt;
import com.anhtin.tmdt.backend.modules.credit.repository.CreditLedgerRepository;
import com.anhtin.tmdt.backend.modules.credit.repository.OverdueDebtRepository;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory;
import com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent;
import com.anhtin.tmdt.backend.modules.notification.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class InterestScheduler {

    private static final Logger log = LoggerFactory.getLogger(InterestScheduler.class);

    private final OverdueDebtRepository overdueDebtRepository;
    private final CreditLedgerRepository creditLedgerRepository;
    private final AgencyDebtService agencyDebtService;
    private final CreditPolicyService creditPolicyService;
    private final NotificationService notificationService;

    public InterestScheduler(
            OverdueDebtRepository overdueDebtRepository,
            CreditLedgerRepository creditLedgerRepository,
            AgencyDebtService agencyDebtService,
            CreditPolicyService creditPolicyService,
            NotificationService notificationService
    ) {
        this.overdueDebtRepository = overdueDebtRepository;
        this.creditLedgerRepository = creditLedgerRepository;
        this.agencyDebtService = agencyDebtService;
        this.creditPolicyService = creditPolicyService;
        this.notificationService = notificationService;
    }

    @Scheduled(cron = "0 0 0 * * *") // Runs every day at midnight
    @Transactional
    public void calculateDailyInterest() {
        log.info("Starting daily overdue interest calculation...");
        List<OverdueDebt> activeDebts = overdueDebtRepository.findByStatus(OverdueDebt.OverdueStatus.ACTIVE);
        double rate = creditPolicyService.getEffectivePolicy().getDailyOverdueInterestRate();

        Map<Long, Double> dailySumByAgency = new HashMap<>();
        Map<Long, Double> accruedSumByAgency = new HashMap<>();
        Map<Long, Integer> countByAgency = new HashMap<>();

        for (OverdueDebt debt : activeDebts) {
            double dailyInterest = debt.getPrincipalAmount() * rate;
            debt.setInterestAccrued(debt.getInterestAccrued() + dailyInterest);
            debt.setLastCalculatedAt(LocalDateTime.now());
            overdueDebtRepository.save(debt);

            CreditLedger ledger = new CreditLedger();
            ledger.setAgencyId(debt.getAgency().getId());
            ledger.setType(CreditLedger.LedgerType.INTEREST);
            ledger.setAmount(dailyInterest);
            ledger.setReferenceId(debt.getOrder().getId().toString());
            creditLedgerRepository.save(ledger);

            agencyDebtService.recordTransaction(debt.getAgency(), debt.getOrder(), "INT-" + debt.getOrder().getId() + "-" + java.util.UUID.randomUUID().toString().substring(0,8),
                com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt.DebtType.INTEREST, "Lãi quá hạn - Đơn " + debt.getOrder().getId(), dailyInterest, 0);

            if (dailyInterest > 0 && debt.getAgency() != null) {
                Long agId = debt.getAgency().getId();
                dailySumByAgency.merge(agId, dailyInterest, Double::sum);
                accruedSumByAgency.merge(agId, debt.getInterestAccrued(), Double::sum);
                countByAgency.merge(agId, 1, Integer::sum);
            }
        }

        // Gửi 1 thông báo tóm tắt lãi quá hạn/ngày/đại lý (chống spam bằng dedupKey)
        LocalDate today = LocalDate.now();
        for (Map.Entry<Long, Double> entry : dailySumByAgency.entrySet()) {
            Long agId = entry.getKey();
            double dailyTotal = entry.getValue();
            double accruedTotal = accruedSumByAgency.getOrDefault(agId, dailyTotal);
            int orderCount = countByAgency.getOrDefault(agId, 1);

            notificationService.publish(
                    NotificationTriggerEvent.forAgency(
                            agId,
                            NotificationCategory.DEBT,
                            "DEBT_INTEREST_CHARGED",
                            "Thông báo phát sinh lãi quá hạn",
                            String.format("Hôm nay phát sinh %,.0fđ tiền lãi quá hạn cho %d đơn hàng. Tổng lãi tích lũy hiện tại: %,.0fđ.",
                                    dailyTotal, orderCount, accruedTotal),
                            "OVERDUE_DEBT",
                            agId,
                            "Debt"
                    ).withDedupKey("DEBT_INTEREST:" + agId + ":" + today)
            );
        }

        log.info("Daily interest calculation completed for {} debts", activeDebts.size());
    }
}
