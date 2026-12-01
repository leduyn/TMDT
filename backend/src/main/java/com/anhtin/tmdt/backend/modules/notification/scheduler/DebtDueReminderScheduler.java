package com.anhtin.tmdt.backend.modules.notification.scheduler;

import com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt;
import com.anhtin.tmdt.backend.modules.credit.repository.AgencyDebtRepository;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory;
import com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent;
import com.anhtin.tmdt.backend.modules.notification.service.NotificationService;
import com.anhtin.tmdt.backend.modules.order.entity.Order;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Component
public class DebtDueReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(DebtDueReminderScheduler.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final AgencyDebtRepository agencyDebtRepository;
    private final NotificationService notificationService;

    public DebtDueReminderScheduler(
            AgencyDebtRepository agencyDebtRepository,
            NotificationService notificationService
    ) {
        this.agencyDebtRepository = agencyDebtRepository;
        this.notificationService = notificationService;
    }

    /**
     * Quét lúc 08:30 mỗi ngày để nhắc nhở các khoản công nợ sắp đến hạn (còn 3 ngày và còn 1 ngày).
     */
    @Scheduled(cron = "0 30 8 * * *")
    @Transactional(readOnly = true)
    public void sendDueSoonReminders() {
        log.info("Starting DebtDueReminderScheduler...");
        LocalDate today = LocalDate.now();
        List<AgencyDebt> debts = agencyDebtRepository.findAll();

        int sentCount = 0;
        for (AgencyDebt debt : debts) {
            if (debt.getAgency() == null || debt.getDueDate() == null) continue;
            if (debt.getRemainingToCollect() <= 0) continue;

            LocalDate dueLocalDate = debt.getDueDate().toLocalDate();
            long daysLeft = ChronoUnit.DAYS.between(today, dueLocalDate);
            if (daysLeft != 3 && daysLeft != 1) continue;

            Order order = debt.getOrder();
            String orderLabel = order != null
                    ? (order.getOrderCode() != null ? order.getOrderCode() : "#" + order.getId())
                    : ("#" + debt.getId());
            Long refId = order != null ? order.getId() : debt.getId();
            String dedupKey = "DEBT_DUE_SOON:" + refId + ":D" + daysLeft + ":" + dueLocalDate;

            String amountStr = String.format("%,.0fđ", debt.getRemainingToCollect());
            String title = "Nhắc nhở sắp đến hạn công nợ";
            String body = String.format(
                    "Đơn hàng %s có khoản công nợ %s sẽ đến hạn vào ngày %s (còn %d ngày). Vui lòng chủ động thanh toán đúng hạn.",
                    orderLabel, amountStr, dueLocalDate.format(DATE_FMT), daysLeft
            );

            NotificationTriggerEvent event = NotificationTriggerEvent.forAgency(
                    debt.getAgency().getId(),
                    NotificationCategory.DEBT,
                    "DEBT_DUE_SOON",
                    title,
                    body,
                    "ORDER",
                    refId,
                    "Debt"
            ).withDedupKey(dedupKey)
             .withMetadata(Map.of(
                     "orderCode", orderLabel,
                     "remainingAmount", debt.getRemainingToCollect(),
                     "daysLeft", daysLeft,
                     "dueDate", dueLocalDate.toString()
             ));

            notificationService.publish(event);
            sentCount++;
        }

        if (sentCount > 0) {
            log.info("DebtDueReminderScheduler published {} due-soon notifications.", sentCount);
        }
    }
}
