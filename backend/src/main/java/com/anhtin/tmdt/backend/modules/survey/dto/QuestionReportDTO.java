package com.anhtin.tmdt.backend.modules.survey.dto;

import java.util.List;

public class QuestionReportDTO {
    private Long questionId;
    private String questionTitle;
    private String questionType;
    private int totalAnswers;
    private List<OptionStatDTO> optionStats;
    private List<TextAnswerDTO> textAnswers;
    private NumberStatsDTO numberStats;

    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public String getQuestionTitle() { return questionTitle; }
    public void setQuestionTitle(String questionTitle) { this.questionTitle = questionTitle; }
    public String getQuestionType() { return questionType; }
    public void setQuestionType(String questionType) { this.questionType = questionType; }
    public int getTotalAnswers() { return totalAnswers; }
    public void setTotalAnswers(int totalAnswers) { this.totalAnswers = totalAnswers; }
    public List<OptionStatDTO> getOptionStats() { return optionStats; }
    public void setOptionStats(List<OptionStatDTO> optionStats) { this.optionStats = optionStats; }
    public List<TextAnswerDTO> getTextAnswers() { return textAnswers; }
    public void setTextAnswers(List<TextAnswerDTO> textAnswers) { this.textAnswers = textAnswers; }
    public NumberStatsDTO getNumberStats() { return numberStats; }
    public void setNumberStats(NumberStatsDTO numberStats) { this.numberStats = numberStats; }

    public static class OptionStatDTO {
        private String label;
        private String value;
        private long count;
        private double percentage;

        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public String getValue() { return value; }
        public void setValue(String value) { this.value = value; }
        public long getCount() { return count; }
        public void setCount(long count) { this.count = count; }
        public double getPercentage() { return percentage; }
        public void setPercentage(double percentage) { this.percentage = percentage; }
    }

    public static class TextAnswerDTO {
        private Long agencyId;
        private String agencyName;
        private String value;
        private String answeredAt;
        private String targetType;
        private String targetId;
        private String targetName;

        public Long getAgencyId() { return agencyId; }
        public void setAgencyId(Long agencyId) { this.agencyId = agencyId; }
        public String getAgencyName() { return agencyName; }
        public void setAgencyName(String agencyName) { this.agencyName = agencyName; }
        public String getValue() { return value; }
        public void setValue(String value) { this.value = value; }
        public String getAnsweredAt() { return answeredAt; }
        public void setAnsweredAt(String answeredAt) { this.answeredAt = answeredAt; }
        public String getTargetType() { return targetType; }
        public void setTargetType(String targetType) { this.targetType = targetType; }
        public String getTargetId() { return targetId; }
        public void setTargetId(String targetId) { this.targetId = targetId; }
        public String getTargetName() { return targetName; }
        public void setTargetName(String targetName) { this.targetName = targetName; }
    }

    public static class NumberStatsDTO {
        private long count;
        private Double min;
        private Double max;
        private Double avg;
        private Double sum;
        private List<NumberBucketDTO> distribution;

        public long getCount() { return count; }
        public void setCount(long count) { this.count = count; }
        public Double getMin() { return min; }
        public void setMin(Double min) { this.min = min; }
        public Double getMax() { return max; }
        public void setMax(Double max) { this.max = max; }
        public Double getAvg() { return avg; }
        public void setAvg(Double avg) { this.avg = avg; }
        public Double getSum() { return sum; }
        public void setSum(Double sum) { this.sum = sum; }
        public List<NumberBucketDTO> getDistribution() { return distribution; }
        public void setDistribution(List<NumberBucketDTO> distribution) { this.distribution = distribution; }
    }

    public static class NumberBucketDTO {
        private String label;
        private double from;
        private double to;
        private long count;

        public String getLabel() { return label; }
        public void setLabel(String label) { this.label = label; }
        public double getFrom() { return from; }
        public void setFrom(double from) { this.from = from; }
        public double getTo() { return to; }
        public void setTo(double to) { this.to = to; }
        public long getCount() { return count; }
        public void setCount(long count) { this.count = count; }
    }
}
