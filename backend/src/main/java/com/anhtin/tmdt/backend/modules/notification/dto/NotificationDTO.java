package com.anhtin.tmdt.backend.modules.notification.dto;

import java.time.LocalDateTime;
import java.util.Map;

public class NotificationDTO {
    private Long id;
    private Long campaignId;
    private String category;
    private String eventCode;
    private String title;
    private String body;
    private String type; // Backward compatible alias of category
    private String imageUrl;
    private boolean hasRichContent;
    private String referenceType;
    private Long referenceId;
    private String deepLinkScreen;
    private Map<String, Object> metadata;
    private boolean read;
    private LocalDateTime readAt;
    private LocalDateTime createdAt;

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
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public boolean isHasRichContent() { return hasRichContent; }
    public void setHasRichContent(boolean hasRichContent) { this.hasRichContent = hasRichContent; }
    public String getReferenceType() { return referenceType; }
    public void setReferenceType(String referenceType) { this.referenceType = referenceType; }
    public Long getReferenceId() { return referenceId; }
    public void setReferenceId(Long referenceId) { this.referenceId = referenceId; }
    public String getDeepLinkScreen() { return deepLinkScreen; }
    public void setDeepLinkScreen(String deepLinkScreen) { this.deepLinkScreen = deepLinkScreen; }
    public Map<String, Object> getMetadata() { return metadata; }
    public void setMetadata(Map<String, Object> metadata) { this.metadata = metadata; }
    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
    public LocalDateTime getReadAt() { return readAt; }
    public void setReadAt(LocalDateTime readAt) { this.readAt = readAt; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
