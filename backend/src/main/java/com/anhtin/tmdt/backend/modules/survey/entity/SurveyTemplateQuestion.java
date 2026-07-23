package com.anhtin.tmdt.backend.modules.survey.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "survey_template_questions",
       uniqueConstraints = @UniqueConstraint(columnNames = {"template_id", "question_id"}))
public class SurveyTemplateQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "template_id", nullable = false)
    private SurveyTemplate template;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private SurveyQuestion question;

    @Transient
    private Long questionId;

    @Column(name = "sort_order")
    private Integer sortOrder = 0;

    private boolean required = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public SurveyTemplate getTemplate() { return template; }
    public void setTemplate(SurveyTemplate template) { this.template = template; }
    public SurveyQuestion getQuestion() { return question; }
    public void setQuestion(SurveyQuestion question) { this.question = question; }
    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public boolean isRequired() { return required; }
    public void setRequired(boolean required) { this.required = required; }
}
