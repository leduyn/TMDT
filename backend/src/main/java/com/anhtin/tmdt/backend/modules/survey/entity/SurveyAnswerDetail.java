package com.anhtin.tmdt.backend.modules.survey.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "survey_answer_details")
public class SurveyAnswerDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "answer_id", nullable = false)
    private SurveyAnswer answer;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(name = "option_id")
    private Long optionId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String value;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public SurveyAnswer getAnswer() { return answer; }
    public void setAnswer(SurveyAnswer answer) { this.answer = answer; }
    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public Long getOptionId() { return optionId; }
    public void setOptionId(Long optionId) { this.optionId = optionId; }
    public String getValue() { return value; }
    public void setValue(String value) { this.value = value; }
}
