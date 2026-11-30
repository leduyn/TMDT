package com.anhtin.tmdt.backend.modules.credit.scheduler;

import com.anhtin.tmdt.backend.modules.agency.entity.Agency;
import com.anhtin.tmdt.backend.modules.agency.entity.AgencyType;
import com.anhtin.tmdt.backend.modules.agency.repository.AgencyRepository;
import com.anhtin.tmdt.backend.modules.credit.service.CustomerCreditSettingService;
import com.anhtin.tmdt.backend.modules.credit.service.CustomerRankingService;
import com.anhtin.tmdt.backend.modules.credit.service.DebtSettlementEngine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
public class CreditV9Scheduler {

    private static final Logger log = LoggerFactory.getLogger(CreditV9Scheduler.class);

    @Autowired
    private CustomerCreditSettingService settingService;

    @Autowired
    private DebtSettlementEngine settlementEngine;

    @Autowired
    private CustomerRankingService rankingService;

    @Autowired
    private AgencyRepository agencyRepository;

    /**
     * Kích hoạt các thiết lập công nợ Chờ áp dụng (PENDING_EFFECTIVE) khi đến thời điểm áp dụng
     * Chạy định kỳ mỗi 5 phút
     */
    @Scheduled(cron = "0 */5 * * * *")
    public void scheduleCreditSettingActivations() {
        try {
            settingService.processScheduledActivations();
        } catch (Exception e) {
            log.error("Lỗi chạy scheduler kích hoạt thiết lập công nợ: {}", e.getMessage(), e);
        }
    }

    /**
     * Cấn trừ Tiền bảo lãnh (TBL) vào lúc 23:00 ngày đến hạn [BR-CN-CAN-004]
     * Chạy lúc 23:00:00 hàng ngày
     */
    @Scheduled(cron = "0 0 23 * * *")
    public void scheduleDailyGuaranteeOffset() {
        log.info("Bắt đầu quét tự động cấn trừ Tiền bảo lãnh (TBL) lúc 23:00...");
        try {
            List<Agency> wholesaleAgencies = agencyRepository.findAll().stream()
                    .filter(a -> a.getType() == AgencyType.WHOLESALE)
                    .toList();

            for (Agency a : wholesaleAgencies) {
                settlementEngine.executeGuaranteeOffset(a.getId(), true);
            }
            log.info("Hoàn tất cấn trừ TBL hàng ngày cho {} khách bán sỉ", wholesaleAgencies.size());
        } catch (Exception e) {
            log.error("Lỗi chạy scheduler cấn trừ TBL: {}", e.getMessage(), e);
        }
    }

    /**
     * Xét cấp bậc định kỳ lúc 23:00 ngày cuối tháng
     */
    @Scheduled(cron = "0 0 23 28-31 * *")
    public void scheduleRankingEvaluation() {
        LocalDate today = LocalDate.now();
        // Kiểm tra xem hôm nay có phải ngày cuối cùng của tháng hay không
        if (today.getDayOfMonth() == today.lengthOfMonth()) {
            boolean isYearEnd = (today.getMonthValue() == 12);
            log.info("Chạy xét cấp bậc định kỳ ngày cuối tháng (isYearEnd={})...", isYearEnd);
            try {
                rankingService.evaluateAllRanks(isYearEnd);
            } catch (Exception e) {
                log.error("Lỗi chạy scheduler xét cấp bậc: {}", e.getMessage(), e);
            }
        }
    }
}

