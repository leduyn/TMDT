package com.anhtin.tmdt.backend.modules.notification.repository;

import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCampaign;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCampaignStatus;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationCampaignRepository extends JpaRepository<NotificationCampaign, Long> {

    List<NotificationCampaign> findByStatusAndScheduledAtLessThanEqual(
            NotificationCampaignStatus status,
            LocalDateTime now
    );

    @Query("""
        SELECT c FROM NotificationCampaign c
        WHERE (:status IS NULL OR c.status = :status)
          AND (:category IS NULL OR c.category = :category)
          AND (:search IS NULL OR LOWER(c.title) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(c.body) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY c.createdAt DESC
    """)
    Page<NotificationCampaign> searchCampaigns(
            @Param("status") NotificationCampaignStatus status,
            @Param("category") NotificationCategory category,
            @Param("search") String search,
            Pageable pageable
    );
}
