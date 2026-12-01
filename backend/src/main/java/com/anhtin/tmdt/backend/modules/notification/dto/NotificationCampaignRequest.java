package com.anhtin.tmdt.backend.modules.notification.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class NotificationCampaignRequest {
    private String title;
    private String body;
    private String detailContent;
    private String imageUrl;
    private String category = "PROMOTION";

    private String targetType = "ALL_AGENCIES"; // ALL_AGENCIES | BY_AGENCY_TYPE | SPECIFIC_AGENCIES
    private String targetAgencyType; // WHOLESALE | RETAIL
    private List<Long> targetAgencyIds = new ArrayList<>();

    private String actionType = "NONE"; // NONE | PRODUCT_LIST | CATEGORY_LIST | PROMOTION | URL | SCREEN
    private String actionTarget;
    private List<Long> attachedProductIds = new ArrayList<>();
    private List<Long> attachedCategoryIds = new ArrayList<>();
    private String linkedPromotionType; // PROMOTION | REBATE | ACTIVATION_INCENTIVE
    private Long linkedPromotionId;

    private boolean sendNow = false;
    private LocalDateTime scheduledAt;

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
    public boolean isSendNow() { return sendNow; }
    public void setSendNow(boolean sendNow) { this.sendNow = sendNow; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }
}
