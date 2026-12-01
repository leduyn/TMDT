package com.anhtin.tmdt.backend.modules.notification.repository;

import com.anhtin.tmdt.backend.modules.notification.entity.NotificationDeviceToken;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationRecipientType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface NotificationDeviceTokenRepository extends JpaRepository<NotificationDeviceToken, Long> {

    Optional<NotificationDeviceToken> findByExpoPushToken(String expoPushToken);

    List<NotificationDeviceToken> findByRecipientTypeAndRecipientIdAndActiveTrue(
            NotificationRecipientType recipientType,
            Long recipientId
    );

    List<NotificationDeviceToken> findByRecipientTypeAndRecipientIdInAndActiveTrue(
            NotificationRecipientType recipientType,
            Collection<Long> recipientIds
    );

    long countByActiveTrue();
}
