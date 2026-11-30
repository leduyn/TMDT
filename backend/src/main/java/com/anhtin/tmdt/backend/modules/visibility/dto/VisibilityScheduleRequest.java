package com.anhtin.tmdt.backend.modules.visibility.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;
import java.util.List;

public class VisibilityScheduleRequest {
    @NotBlank(message = "Tên phiếu hẹn giờ không được để trống")
    private String name;
    private String note;

    @NotNull(message = "Vui lòng chọn thiết lập đối tượng")
    private Long profileId;

    @NotNull(message = "Vui lòng chọn thời gian hẹn giờ")
    private LocalDateTime scheduledAt;

    private boolean executeImmediately = false;

    @NotEmpty(message = "Phiếu hẹn giờ phải có ít nhất 1 danh mục hoặc sản phẩm")
    private List<ScheduleItemRequest> items;

    public static class ScheduleItemRequest {
        @NotBlank
        private String targetType; // PRODUCT | CATEGORY
        @NotNull
        private Long targetId;
        @NotBlank
        private String action; // SHOW | HIDE
        private String note;

        public String getTargetType() { return targetType; }
        public void setTargetType(String targetType) { this.targetType = targetType; }
        public Long getTargetId() { return targetId; }
        public void setTargetId(Long targetId) { this.targetId = targetId; }
        public String getAction() { return action; }
        public void setAction(String action) { this.action = action; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Long getProfileId() { return profileId; }
    public void setProfileId(Long profileId) { this.profileId = profileId; }
    public LocalDateTime getScheduledAt() { return scheduledAt; }
    public void setScheduledAt(LocalDateTime scheduledAt) { this.scheduledAt = scheduledAt; }
    public boolean isExecuteImmediately() { return executeImmediately; }
    public void setExecuteImmediately(boolean executeImmediately) { this.executeImmediately = executeImmediately; }
    public List<ScheduleItemRequest> getItems() { return items; }
    public void setItems(List<ScheduleItemRequest> items) { this.items = items; }
}

