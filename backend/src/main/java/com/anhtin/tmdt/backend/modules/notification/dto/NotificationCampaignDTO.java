package com.anhtin.tmdt.backend.modules.notification.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class NotificationCampaignDTO {
    private Long id;
    private String title;
    private String body;
    private String detailContent;
    private String imageUrl;
    private String category;

    private String targetType;
    private String targetAgencyType;
    private List<Long> targetAgencyIds = new ArrayList<>();

    private String actionType;
    private String actionTarget;
    private List<Long> attachedProductIds = new ArrayList<>();
    private List<Long> attachedCategoryIds = new ArrayList<>();
    private String linkedPromotionType;
    private Long linkedPromotionId;
    private String linkedPromotionName;

    private String status;
    private LocalDateTime scheduledAt;
    private LocalDateTime sentAt;
    private int totalRecipients;
    private int sentPushCount;
    private int failedPushCount;
    private long readCount;
    private double openRate;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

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
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetAgencyType() { return targetAgencyType; }
    public void setTargetAgencyType(String targetAgencyType) { this.targetAgencyType = targetAgencyType; }
    public List<Long> getTargetAgencyIds() { return targetAgencyIds; }
    public void setTargetAgencyIds(List<Long> targetAgencyIds) { this.targetAgencyIds = targetAgencyIds; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }
    public List<Long> getAttachedProductIds() { return attachedProductIds; }
    public void setAttachedProductIds(List<Long> attachedProductIds) { this.attachedProductIds = attachedProductIds; }
    public List<Long> getAttachedCategoryIds() { return attachedCategoryIds; }
    public void setAttachedCategoryIds(List<Long> attachedCategoryIds) { this.attachedCategoryIds = attachedCategoryIds; }
    public String getLinkedPromotionType() { return linkedPromotionType; }
    public void setLinkedPromotionType(String linkedPromotionType) { this.linkedPromotionType = linkedPromotionType; }
    public Long getLinkedPromotionId() { return linkedPromotionId; }
    public void setLinkedPromotionId(Long linkedPromotionId) { this.linkedPromotionId = linkedPromotionId; }
    public String getLinkedPromotionName() { return linkedPromotionName; }
    public void setLinkedPromotionName(String linkedPromotionName) { this.linkedPromotionName = linkedPromotionName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }
    public LocalDateTime getSentAt() { return sentAt; }
    public void setSentAt(LocalDateTime sentAt) { this.sentAt = sentAt; }
    public int getTotalRecipients() { return totalRecipients; }
    public void setTotalRecipients(int totalRecipients) { this.totalRecipients = totalRecipients; }
    public int getSentPushCount() { return sentPushCount; }
    public void setSentPushCount(int sentPushCount) { this.sentPushCount = sentPushCount; }
    public int getFailedPushCount() { return failedPushCount; }
    public void setFailedPushCount(int failedPushCount) { this.failedPushCount = failedPushCount; }
    public long getReadCount() { return readCount; }
    public void setReadCount(long readCount) { this.readCount = readCount; }
    public double getOpenRate() { return openRate; }
    public void setOpenRate(double openRate) { this.openRate = openRate; }
    public String getCreatedBy() { return createdBy; }
    public void setCreatedBy(String createdBy) { this.createdBy = createdBy; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
