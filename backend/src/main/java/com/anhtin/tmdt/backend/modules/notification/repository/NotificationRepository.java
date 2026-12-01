package com.anhtin.tmdt.backend.modules.notification.repository;

import com.anhtin.tmdt.backend.modules.notification.entity.Notification;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationPushStatus;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationRecipientType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    boolean existsByDedupKey(String dedupKey);

    Optional<Notification> findByIdAndRecipientTypeAndRecipientId(
            Long id,
            NotificationRecipientType recipientType,
            Long recipientId
    );

    @Query("""
        SELECT n FROM Notification n
        WHERE n.recipientType = :recipientType
          AND n.recipientId = :recipientId
          AND (:category IS NULL OR n.category = :category)
          AND (:unreadOnly = false OR n.read = false)
        ORDER BY n.createdAt DESC
    """)
    Page<Notification> findForRecipient(
            @Param("recipientType") NotificationRecipientType recipientType,
            @Param("recipientId") Long recipientId,
            @Param("category") NotificationCategory category,
            @Param("unreadOnly") boolean unreadOnly,
            Pageable pageable
    );

    long countByRecipientTypeAndRecipientIdAndReadFalse(
            NotificationRecipientType recipientType,
            Long recipientId
    );

    long countByCampaignIdAndReadTrue(Long campaignId);

    long countByCampaignId(Long campaignId);

    long countByPushStatus(NotificationPushStatus pushStatus);

    long countByReadTrue();

    @Modifying
    @Query("""
        UPDATE Notification n
        SET n.read = true, n.readAt = :now
        WHERE n.recipientType = :recipientType
          AND n.recipientId = :recipientId
          AND n.read = false
          AND (:category IS NULL OR n.category = :category)
    """)
    int markAllAsRead(
            @Param("recipientType") NotificationRecipientType recipientType,
            @Param("recipientId") Long recipientId,
            @Param("category") NotificationCategory category,
            @Param("now") LocalDateTime now
    );

    @Query("""
        SELECT n FROM Notification n
        WHERE (:agencyId IS NULL OR n.agencyId = :agencyId)
          AND (:category IS NULL OR n.category = :category)
          AND (:pushStatus IS NULL OR n.pushStatus = :pushStatus)
          AND (:campaignId IS NULL OR n.campaignId = :campaignId)
        ORDER BY n.createdAt DESC
    """)
    Page<Notification> findAdminLogs(
            @Param("agencyId") Long agencyId,
            @Param("category") NotificationCategory category,
            @Param("pushStatus") NotificationPushStatus pushStatus,
            @Param("campaignId") Long campaignId,
            Pageable pageable
    );
}
