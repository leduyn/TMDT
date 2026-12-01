package com.anhtin.tmdt.backend.modules.notification.event;

import com.anhtin.tmdt.backend.modules.notification.entity.NotificationCategory;
import com.anhtin.tmdt.backend.modules.notification.entity.NotificationRecipientType;

import java.util.Map;

public class NotificationTriggerEvent {

    private NotificationRecipientType recipientType;
    private Long recipientId;
    private Long agencyId;
    private NotificationCategory category;
    private String eventCode;
    private String title;
    private String body;
    private String imageUrl;
    private boolean hasRichContent;
    private String referenceType;
    private Long referenceId;
    private String deepLinkScreen;
    private Map<String, Object> metadata;
    private String dedupKey;

    public static NotificationTriggerEvent forAgency(
            Long agencyId,
            NotificationCategory category,
            String eventCode,
            String title,
            String body,
            String referenceType,
            Long referenceId,
            String deepLinkScreen
    ) {
        NotificationTriggerEvent e = new NotificationTriggerEvent();
        e.setRecipientType(NotificationRecipientType.AGENCY);
        e.setRecipientId(agencyId);
        e.setAgencyId(agencyId);
        e.setCategory(category);
        e.setEventCode(eventCode);
        e.setTitle(title);
        e.setBody(body);
        e.setReferenceType(referenceType);
        e.setReferenceId(referenceId);
        e.setDeepLinkScreen(deepLinkScreen);
        return e;
    }

    public static NotificationTriggerEvent forAgencyStaff(
            Long staffId,
            Long agencyId,
            NotificationCategory category,
            String eventCode,
            String title,
            String body,
            String referenceType,
            Long referenceId,
            String deepLinkScreen
    ) {
        NotificationTriggerEvent e = new NotificationTriggerEvent();
        e.setRecipientType(NotificationRecipientType.AGENCY_STAFF);
        e.setRecipientId(staffId);
        e.setAgencyId(agencyId);
        e.setCategory(category);
        e.setEventCode(eventCode);
        e.setTitle(title);
        e.setBody(body);
        e.setReferenceType(referenceType);
        e.setReferenceId(referenceId);
        e.setDeepLinkScreen(deepLinkScreen);
        return e;
    }

    public NotificationTriggerEvent withDedupKey(String dedupKey) {
        this.dedupKey = dedupKey;
        return this;
    }

    public NotificationTriggerEvent withMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
        return this;
    }

    public NotificationTriggerEvent withImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
        return this;
    }

    public NotificationRecipientType getRecipientType() { return recipientType; }
    public void setRecipientType(NotificationRecipientType recipientType) { this.recipientType = recipientType; }
    public Long getRecipientId() { return recipientId; }
    public void setRecipientId(Long recipientId) { this.recipientId = recipientId; }
    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public NotificationCategory getCategory() { return category; }
    public void setCategory(NotificationCategory category) { this.category = category; }
    public String getEventCode() { return eventCode; }
    public void setEventCode(String eventCode) { this.eventCode = eventCode; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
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
    public String getDedupKey() { return dedupKey; }
    public void setDedupKey(String dedupKey) { this.dedupKey = dedupKey; }
}
