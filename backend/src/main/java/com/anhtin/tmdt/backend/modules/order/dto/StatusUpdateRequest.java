package com.anhtin.tmdt.backend.modules.order.dto;

public class StatusUpdateRequest {
    private String status;
    private String note;
    private String reason;

    public StatusUpdateRequest() {}

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
