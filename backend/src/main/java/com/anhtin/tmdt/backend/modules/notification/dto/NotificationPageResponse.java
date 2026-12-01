package com.anhtin.tmdt.backend.modules.notification.dto;

import java.util.List;

public class NotificationPageResponse {
    private List<NotificationDTO> content;
    private long unreadCount;
    private long totalElements;
    private int page;
    private int size;
    private boolean hasMore;

    public List<NotificationDTO> getContent() { return content; }
    public void setContent(List<NotificationDTO> content) { this.content = content; }
    public long getUnreadCount() { return unreadCount; }
    public void setUnreadCount(long unreadCount) { this.unreadCount = unreadCount; }
    public long getTotalElements() { return totalElements; }
    public void setTotalElements(long totalElements) { this.totalElements = totalElements; }
    public int getPage() { return page; }
    public void setPage(int page) { this.page = page; }
    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }
    public boolean isHasMore() { return hasMore; }
    public void setHasMore(boolean hasMore) { this.hasMore = hasMore; }
}
