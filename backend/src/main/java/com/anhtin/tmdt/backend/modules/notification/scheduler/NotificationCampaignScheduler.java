package com.anhtin.tmdt.backend.modules.notification.scheduler;

import com.anhtin.tmdt.backend.modules.notification.service.NotificationCampaignService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NotificationCampaignScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationCampaignScheduler.class);

    private final NotificationCampaignService campaignService;

    public NotificationCampaignScheduler(NotificationCampaignService campaignService) {
        this.campaignService = campaignService;
    }

    /**
     * Kiểm tra mỗi phút để tự động phát sóng các chiến dịch thông báo hẹn giờ (SCHEDULED).
     */
    @Scheduled(cron = "0 * * * * *")
    public void runScheduledCampaigns() {
        try {
            campaignService.processScheduledCampaigns();
        } catch (Exception ex) {
            log.error("Error running NotificationCampaignScheduler: {}", ex.getMessage(), ex);
        }
    }
}
