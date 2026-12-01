package com.anhtin.tmdt.backend.modules.notification.service;

import com.anhtin.tmdt.backend.modules.notification.event.NotificationTriggerEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class NotificationEventListener {

    private static final Logger log = LoggerFactory.getLogger(NotificationEventListener.class);

    private final NotificationService notificationService;

    public NotificationEventListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @Async("notificationExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void handleNotificationTrigger(NotificationTriggerEvent event) {
        try {
            notificationService.saveAndDispatch(event);
        } catch (Exception ex) {
            log.error("Failed handling notification event {}: {}", event.getEventCode(), ex.getMessage(), ex);
        }
    }
}
