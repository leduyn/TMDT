package com.anhtin.tmdt.backend.modules.notification.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "notification_campaigns")
public class NotificationCampaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "detail_content", columnDefinition = "TEXT")
    private String detailContent;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private NotificationCategory category = NotificationCategory.PROMOTION;

    @Column(name = "target_type", nullable = false, length = 30)
    private String targetType = "ALL_AGENCIES"; // ALL_AGENCIES | BY_AGENCY_TYPE | SPECIFIC_AGENCIES

    @Column(name = "target_agency_type", length = 20)
    private String targetAgencyType; // WHOLESALE | RETAIL

    @Column(name = "target_agency_ids_json", columnDefinition = "TEXT")
    private String targetAgencyIdsJson;

    @Column(name = "action_type", nullable = false, length = 30)
    private String actionType = "NONE"; // NONE | PRODUCT_LIST | CATEGORY_LIST | PROMOTION | URL | SCREEN

    @Column(name = "action_target", length = 500)
    private String actionTarget;

    @Column(name = "attached_product_ids_json", columnDefinition = "TEXT")
    private String attachedProductIdsJson;

    @Column(name = "attached_category_ids_json", columnDefinition = "TEXT")
    private String attachedCategoryIdsJson;

    @Column(name = "linked_promotion_type", length = 30)
    private String linkedPromotionType; // PROMOTION | REBATE | ACTIVATION_INCENTIVE

    @Column(name = "linked_promotion_id")
    private Long linkedPromotionId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private NotificationCampaignStatus status = NotificationCampaignStatus.DRAFT;

    @Column(name = "scheduled_at")
    private LocalDateTime scheduledAt;

    @Column(name = "sent_at")
    private LocalDateTime sentAt;

    @Column(name = "total_recipients", nullable = false)
    private Integer totalRecipients = 0;

    @Column(name = "sent_push_count", nullable = false)
    private Integer sentPushCount = 0;

    @Column(name = "failed_push_count", nullable = false)
    private Integer failedPushCount = 0;

    @Column(name = "created_by", length = 100)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public String getDetailContent() { return detailContent; }
    public void setDetailContent(String detailContent) { this.detailContent = detailContent; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public NotificationCategory getCategory() { return category; }
    public void setCategory(NotificationCategory category) { this.category = category; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetAgencyType() { return targetAgencyType; }
    public void setTargetAgencyType(String targetAgencyType) { this.targetAgencyType = targetAgencyType; }
    public String getTargetAgencyIdsJson() { return targetAgencyIdsJson; }
    public void setTargetAgencyIdsJson(String targetAgencyIdsJson) { this.targetAgencyIdsJson = targetAgencyIdsJson; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }
    public String getAttachedProductIdsJson() { return attachedProductIdsJson; }
    public void setAttachedProductIdsJson(String attachedProductIdsJson) { this.attachedProductIdsJson = attachedProductIdsJson; }
    public String getAttachedCategoryIdsJson() { return attachedCategoryIdsJson; }
    public void setAttachedCategoryIdsJson(String attachedCategoryIdsJson) { this.attachedCategoryIdsJson = attachedCategoryIdsJson; }
    public String getLinkedPromotionType() { return linkedPromotionType; }
    public void setLinkedPromotionType(String linkedPromotionType) { this.linkedPromotionType = linkedPromotionType; }
    public Long getLinkedPromotionId() { return linkedPromotionId; }
    public void setLinkedPromotionId(Long linkedPromotionId) { this.linkedPromotionId = linkedPromotionId; }
    public NotificationCampaignStatus getStatus() { return status; }
    public void setStatus(NotificationCampaignStatus status) { this.status = status; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }
    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }
    public Integer getTotalRecipients() { return totalRecipients; }
    public void setTotalRecipients(Integer totalRecipients) { this.totalRecipients = totalRecipients; }
    public Integer getSentPushCount() { return sentPushCount; }
    public void setSentPushCount(Integer sentPushCount) { this.sentPushCount = sentPushCount; }
    public Integer getFailedPushCount() { return failedPushCount; }
    public void setFailedPushCount(Integer failedPushCount) { this.failedPushCount = failedPushCount; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
