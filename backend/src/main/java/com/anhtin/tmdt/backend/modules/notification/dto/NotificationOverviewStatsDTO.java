package com.anhtin.tmdt.backend.modules.notification.dto;

public class NotificationOverviewStatsDTO {
    private long totalCampaigns;
    private long totalNotifications;
    private long totalPushSent;
    private long totalPushFailed;
    private long totalRead;
    private double averageOpenRate;
    private long activeDeviceTokens;

    public long getTotalCampaigns() { return totalCampaigns; }
    public void setTotalCampaigns(long totalCampaigns) { this.totalCampaigns = totalCampaigns; }
    public long getTotalNotifications() { return totalNotifications; }
    public void setTotalNotifications(long totalNotifications) { this.totalNotifications = totalNotifications; }
    public long getTotalPushSent() { return totalPushSent; }
    public void setTotalPushSent(long totalPushSent) { this.totalPushSent = totalPushSent; }
    public long getTotalPushFailed() { return totalPushFailed; }
    public void setTotalPushFailed(long totalPushFailed) { this.totalPushFailed = totalPushFailed; }
    public long getTotalRead() { return totalRead; }
    public void setTotalRead(long totalRead) { this.totalRead = totalRead; }
    public double getAverageOpenRate() { return averageOpenRate; }
    public void setAverageOpenRate(double averageOpenRate) { this.averageOpenRate = averageOpenRate; }
    public long getActiveDeviceTokens() { return activeDeviceTokens; }
    public void setActiveDeviceTokens(long activeDeviceTokens) { this.activeDeviceTokens = activeDeviceTokens; }
}
