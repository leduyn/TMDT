package com.anhtin.tmdt.backend.modules.survey.dto;

import java.util.List;

public class SurveyAssignmentStatsDTO {
    private Long assignmentId;
    private String targetType;
    private String targetId;
    private String targetName;
    private String context;
    private String templateTitle;
    private String templateCode;
    private int totalRespondents;
    private List<QuestionInfo> questions;
    private List<AgencyRow> rows;

    public Long getAssignmentId() { return assignmentId; }
    public void setAssignmentId(Long assignmentId) { this.assignmentId = assignmentId; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }
    public String getTargetName() { return targetName; }
    public void setTargetName(String targetName) { this.targetName = targetName; }
    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }
    public String getTemplateTitle() { return templateTitle; }
    public void setTemplateTitle(String templateTitle) { this.templateTitle = templateTitle; }
    public String getTemplateCode() { return templateCode; }
    public void setTemplateCode(String templateCode) { this.templateCode = templateCode; }
    public int getTotalRespondents() { return totalRespondents; }
    public void setTotalRespondents(int totalRespondents) { this.totalRespondents = totalRespondents; }
    public List<QuestionInfo> getQuestions() { return questions; }
    public void setQuestions(List<QuestionInfo> questions) { this.questions = questions; }
    public List<AgencyRow> getRows() { return rows; }
    public void setRows(List<AgencyRow> rows) { this.rows = rows; }

    public static class QuestionInfo {
        private Long questionId;
        private String questionTitle;
        private String questionType;
        private int sortOrder;

        public Long getQuestionId() { return questionId; }
        public void setQuestionId(Long questionId) { this.questionId = questionId; }
        public String getQuestionTitle() { return questionTitle; }
        public void setQuestionTitle(String questionTitle) { this.questionTitle = questionTitle; }
        public String getQuestionType() { return questionType; }
        public void setQuestionType(String questionType) { this.questionType = questionType; }
        public int getSortOrder() { return sortOrder; }
        public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
    }

    public static class AgencyRow {
        private Long agencyId;
        private String agencyName;
        private List<String> answers;
        private String answeredAt;

        public Long getAgencyId() { return agencyId; }
        public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
        public String getAgencyName() { return agencyName; }
        public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
        public List<String> getAnswers() { return answers; }
        public void setAnswers(List<String> answers) { this.answers = answers; }
        public String getAnsweredAt() { return answeredAt; }
        public void setAnsweredAt(String answeredAt) { this.answeredAt = answeredAt; }
    }
}
