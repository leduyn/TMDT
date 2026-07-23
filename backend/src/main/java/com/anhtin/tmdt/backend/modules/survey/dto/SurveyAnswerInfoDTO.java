package com.anhtin.tmdt.backend.modules.survey.dto;

public class SurveyAnswerInfoDTO {
    private Long id;
    private Long categoryId;
    private String question;
    private String questionType;
    private String answer;
    private String answeredAt;

    public SurveyAnswerInfoDTO() {}

    public SurveyAnswerInfoDTO(Long id, Long categoryId, String question, String questionType, String answer, String answeredAt) {
        this.id = id;
        this.categoryId = categoryId;
        this.question = question;
        this.questionType = questionType;
        this.answer = answer;
        this.answeredAt = answeredAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }
    public String getQuestionType() { return questionType; }
    public void setQuestionType(String questionType) { this.questionType = questionType; }
    public String getAnswer() { return answer; }
    public void setAnswer(String answer) { this.answer = answer; }
    public String getAnsweredAt() { return answeredAt; }
    public void setAnsweredAt(String answeredAt) { this.answeredAt = answeredAt; }
}
