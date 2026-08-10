package com.anhtin.tmdt.backend.modules.region.dto;

public class OsmSyncProgressDTO {
    private int totalTasks;
    private int completedTasks;
    private Integer runningTaskOrder;
    private String runningTaskName;
    private int totalSyncedCount;
    private String status; // RUNNING | IDLE

    public int getTotalTasks() { return totalTasks; }
    public void setTotalTasks(int totalTasks) { this.totalTasks = totalTasks; }

    public int getCompletedTasks() { return completedTasks; }
    public void setCompletedTasks(int completedTasks) { this.completedTasks = completedTasks; }

    public Integer getRunningTaskOrder() { return runningTaskOrder; }
    public void setRunningTaskOrder(Integer runningTaskOrder) { this.runningTaskOrder = runningTaskOrder; }

    public String getRunningTaskName() { return runningTaskName; }
    public void setRunningTaskName(String runningTaskName) { this.runningTaskName = runningTaskName; }

    public int getTotalSyncedCount() { return totalSyncedCount; }
    public void setTotalSyncedCount(int totalSyncedCount) { this.totalSyncedCount = totalSyncedCount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
