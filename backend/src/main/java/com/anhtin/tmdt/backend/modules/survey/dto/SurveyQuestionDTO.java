package com.anhtin.tmdt.backend.modules.survey.dto;

import com.anhtin.tmdt.backend.modules.survey.entity.QuestionType;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyQuestion;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyStatus;
import com.anhtin.tmdt.backend.modules.survey.entity.SurveyOption;

import java.util.List;
import java.util.stream.Collectors;

public class SurveyQuestionDTO {
    private Long id;
    private String code;
    private String title;
    private String description;
    private String type;
    private boolean required;
    private Integer sortOrder;
    private String status;
    private List<OptionDTO> options;

    public SurveyQuestionDTO() {}

    public SurveyQuestionDTO(SurveyQuestion entity) {
        this.id = entity.getId();
        this.code = entity.getCode();
        this.title = entity.getTitle();
        this.description = entity.getDescription();
        this.type = entity.getType().name();
        this.sortOrder = entity.getSortOrder();
        this.status = entity.getStatus().name();
        if (entity.getOptions() != null) {
            this.options = entity.getOptions().stream()
                .map(OptionDTO::new)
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
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public boolean isRequired() { return required; }
    public void setRequired(boolean required) { this.required = required; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<OptionDTO> getOptions() { return options; }
    public void setOptions(List<OptionDTO> options) { this.options = options; }

    public static class OptionDTO {
        private Long id;
        private String label;
        private String value;
        private Integer sortOrder;

        public OptionDTO() {}

        public OptionDTO(SurveyOption opt) {
            this.id = opt.getId();
            this.label = opt.getLabel();
            this.value = opt.getValue();
            this.sortOrder = opt.getSortOrder();
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public String getValue() { return value; }
        public void setValue(String value) { this.value = value; }
        public Integer getSortOrder() { return sortOrder; }
        public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    }
}
