package com.anhtin.tmdt.backend.modules.survey.dto;

import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplate;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyTemplateQuestion;

import java.util.List;
import java.util.stream.Collectors;

public class SurveyTemplateDTO {
    private Long id;
    private String code;
    private String title;
    private String description;
    private String status;
    private List<TemplateQuestionDTO> questions;

    public SurveyTemplateDTO() {}

    public SurveyTemplateDTO(SurveyTemplate entity) {
        this.id = entity.getId();
        this.code = entity.getCode();
        this.title = entity.getTitle();
        this.description = entity.getDescription();
        this.status = entity.getStatus().name();
        if (entity.getTemplateQuestions() != null) {
            this.questions = entity.getTemplateQuestions().stream()
                .map(TemplateQuestionDTO::new)
                .collect(Collectors.toList());
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<TemplateQuestionDTO> getQuestions() { return questions; }
    public void setQuestions(List<TemplateQuestionDTO> questions) { this.questions = questions; }

    public static class TemplateQuestionDTO {
        private Long id;
        private Long questionId;
        private String questionCode;
        private String questionTitle;
        private String questionType;
        private boolean required;
        private Integer sortOrder;

        public TemplateQuestionDTO() {}

        public TemplateQuestionDTO(SurveyTemplateQuestion stq) {
            this.id = stq.getId();
            this.questionId = stq.getQuestion().getId();
            this.questionCode = stq.getQuestion().getCode();
            this.questionTitle = stq.getQuestion().getTitle();
            this.questionType = stq.getQuestion().getType().name();
            this.required = stq.isRequired();
            this.sortOrder = stq.getSortOrder();
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getQuestionId() { return questionId; }
        public void setQuestionId(Long questionId) { this.questionId = questionId; }
        public String getQuestionCode() { return questionCode; }
        public void setQuestionCode(String questionCode) { this.questionCode = questionCode; }
        public String getQuestionTitle() { return questionTitle; }
        public void setQuestionTitle(String questionTitle) { this.questionTitle = questionTitle; }
        public String getQuestionType() { return questionType; }
        public void setQuestionType(String questionType) { this.questionType = questionType; }
        public boolean isRequired() { return required; }
        public void setRequired(boolean required) { this.required = required; }
        public Integer getSortOrder() { return sortOrder; }
        public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    }
}
