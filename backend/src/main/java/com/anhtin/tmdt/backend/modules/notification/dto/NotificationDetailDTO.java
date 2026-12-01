package com.anhtin.tmdt.backend.modules.notification.dto;

import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class NotificationDetailDTO {
    private Long id;
    private Long campaignId;
    private String category;
    private String eventCode;
    private String title;
    private String body;
    private String detailContent;
    private String imageUrl;
    private String actionType;
    private String actionTarget;
    private String referenceType;
    private Long referenceId;
    private String deepLinkScreen;
    private boolean read;
    private LocalDateTime createdAt;

    private List<ProductDTO> attachedProducts = new ArrayList<>();
    private List<AttachedCategoryDTO> attachedCategories = new ArrayList<>();
    private LinkedPromotionDTO linkedPromotion;

    public static class AttachedCategoryDTO {
        private Long id;
        private String name;
        private String imageUrl;

        public AttachedCategoryDTO() {}
        public AttachedCategoryDTO(Long id, String name, String imageUrl) {
            this.id = id;
            this.name = name;
            this.imageUrl = imageUrl;
        }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    }

    public static class LinkedPromotionDTO {
        private String type; // PROMOTION | REBATE | ACTIVATION_INCENTIVE
        private Long id;
        private String code;
        private String name;
        private String description;
        private LocalDateTime startDate;
        private LocalDateTime endDate;
        private String deepLinkScreen;

        public String getType() { return type; }
        public void setType(String type) { this.type = type; }
        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public LocalDateTime getStartDate() { return startDate; }
        public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
        public LocalDateTime getEndDate() { return endDate; }
        public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
        public String getDeepLinkScreen() { return deepLinkScreen; }
        public void setDeepLinkScreen(String deepLinkScreen) { this.deepLinkScreen = deepLinkScreen; }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCampaignId() { return campaignId; }
    public void setCampaignId(Long campaignId) { this.campaignId = campaignId; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getEventCode() { return eventCode; }
    public void setEventCode(String eventCode) { this.eventCode = eventCode; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public String getDetailContent() { return detailContent; }
    public void setDetailContent(String detailContent) { this.detailContent = detailContent; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }
    public String getActionTarget() { return actionTarget; }
    public void setActionTarget(String actionTarget) { this.actionTarget = actionTarget; }
    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }
    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }
    public String getDeepLinkScreen() { return deepLinkScreen; }
    public void setDeepLinkScreen(String deepLinkScreen) { this.deepLinkScreen = deepLinkScreen; }
    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public List<ProductDTO> getAttachedProducts() { return attachedProducts; }
    public void setAttachedProducts(List<ProductDTO> attachedProducts) { this.attachedProducts = attachedProducts; }
    public List<AttachedCategoryDTO> getAttachedCategories() { return attachedCategories; }
    public void setAttachedCategories(List<AttachedCategoryDTO> attachedCategories) { this.attachedCategories = attachedCategories; }
    public LinkedPromotionDTO getLinkedPromotion() { return linkedPromotion; }
    public void setLinkedPromotion(LinkedPromotionDTO linkedPromotion) { this.linkedPromotion = linkedPromotion; }
}
