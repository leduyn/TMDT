package com.anhtin.tmdt.backend.modules.transporter.dto;

public class TransporterStatusUpdateRequest {
    private String status;
    private String notes;

    public TransporterStatusUpdateRequest() {}

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}