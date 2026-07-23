package com.anhtin.tmdt.backend.modules.survey.dto;

import com.anhtin.tmdt.backend.modules.survey.entity.SurveyAssignment;

import java.time.LocalDateTime;

public class SurveyAssignmentDTO {
    private Long id;
    private Long templateId;
    private String templateCode;
    private String templateTitle;
    private String targetType;
    private String targetId;
    private String targetName;
    private String context;
    private Integer priority;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String status;

    public SurveyAssignmentDTO() {}

    public SurveyAssignmentDTO(SurveyAssignment entity) {
        this.id = entity.getId();
        this.templateId = entity.getTemplate().getId();
        this.templateCode = entity.getTemplate().getCode();
        this.templateTitle = entity.getTemplate().getTitle();
        this.targetType = entity.getTargetType().name();
        this.targetId = entity.getTargetId();
        this.targetName = entity.getTargetName();
        this.context = entity.getContext() != null ? entity.getContext().name() : null;
        this.priority = entity.getPriority();
        this.startDate = entity.getStartDate();
        this.endDate = entity.getEndDate();
        this.status = entity.getStatus().name();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getTemplateId() { return templateId; }
    public void setTemplateId(Long templateId) { this.templateId = templateId; }
    public String getTemplateCode() { return templateCode; }
    public String getTargetName() { return targetName; }
    public void setTargetName(String targetName) { this.targetName = targetName; }
    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }
    public void setTemplateCode(String templateCode) { this.templateCode = templateCode; }
    public String getTemplateTitle() { return templateTitle; }
    public void setTemplateTitle(String templateTitle) { this.templateTitle = templateTitle; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }
    public Integer getPriority() { return priority; }
    public void setPriority(Integer priority) { this.priority = priority; }
    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }
    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
