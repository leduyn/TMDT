package com.anhtin.tmdt.backend.modules.region.dto;

public class SyncStatusDTO {
    private boolean running;
    private String status;
    private Integer totalRecords;

    public SyncStatusDTO() {}

    public SyncStatusDTO(boolean running, String status, Integer totalRecords) {
        this.running = running;
        this.status = status;
        this.totalRecords = totalRecords;
    }

    public boolean isRunning() { return running; }
    public void setRunning(boolean running) { this.running = running; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public Integer getTotalRecords() { return totalRecords; }
    public void setTotalRecords(Integer totalRecords) { this.totalRecords = totalRecords; }
}
