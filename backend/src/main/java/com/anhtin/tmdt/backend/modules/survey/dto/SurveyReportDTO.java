package com.anhtin.tmdt.backend.modules.survey.dto;

import java.util.List;

public class SurveyReportDTO {
    private Long templateId;
    private String templateCode;
    private String templateTitle;
    private int totalRespondents;
    private List<QuestionReportDTO> questions;

    public Long getTemplateId() { return templateId; }
    public void setTemplateId(Long templateId) { this.templateId = templateId; }
    public String getTemplateCode() { return templateCode; }
    public void setTemplateCode(String templateCode) { this.templateCode = templateCode; }
    public String getTemplateTitle() { return templateTitle; }
    public void setTemplateTitle(String templateTitle) { this.templateTitle = templateTitle; }
    public int getTotalRespondents() { return totalRespondents; }
    public void setTotalRespondents(int totalRespondents) { this.totalRespondents = totalRespondents; }
    public List<QuestionReportDTO> getQuestions() { return questions; }
    public void setQuestions(List<QuestionReportDTO> questions) { this.questions = questions; }
}
