package com.anhtin.tmdt.backend.modules.survey.dto;

import java.util.List;

public class RuntimeAnswerRequest {
    private Long agencyId;
    private String targetType;
    private String targetId;
    private String context;
    private List<AnswerEntry> answers;

    public Long getAgencyId() { return agencyId; }
    public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }
    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }
    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }
    public List<AnswerEntry> getAnswers() { return answers; }
    public void setAnswers(List<AnswerEntry> answers) { this.answers = answers; }

    public static class AnswerEntry {
        private Long questionId;
        private Long optionId;
        private String value;

        public Long getQuestionId() { return questionId; }
        public void setQuestionId(Long questionId) { this.questionId = questionId; }
        public Long getOptionId() { return optionId; }
        public void setOptionId(Long optionId) { this.optionId = optionId; }
        public String getValue() { return value; }
        public void setValue(String value) { this.value = value; }
    }
}
