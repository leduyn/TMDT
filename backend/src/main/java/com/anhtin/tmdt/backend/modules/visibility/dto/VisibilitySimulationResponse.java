package com.anhtin.tmdt.backend.modules.visibility.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class VisibilitySimulationResponse {
    private Long productId;
    private String productName;
    private boolean visible;
    private String decisionSource; // RULE | DEFAULT_PRODUCT
    private Long winningRuleId;
    private String winningRuleName;
    private String winningAction;
    private String resolvedContextSummary;
    private List<MatchedRuleTrace> matchedRules = new ArrayList<>();

    public static class MatchedRuleTrace {
        private Long ruleId;
        private String ruleName;
        private String action;
        private int directPriority; // 2 = Direct Agency & Customer, 1 = Direct Agency or Customer, 0 = Filter only
        private int priority1Score; // 0, 1, 2
        private int priority2Score; // matched conditions count
        private String priorityLabel; // e.g. (ƯT 1 + 2) + (ƯT 2 + 4)
        private int scopeRank; // 1000 = Product, 100+level = Category, 0 = All
        private int matchedConditionCount;
        private LocalDateTime effectiveStart;
        private boolean winner;
        private String reason;

        public Long getRuleId() { return ruleId; }
        public void setRuleId(Long ruleId) { this.ruleId = ruleId; }
        public String getRuleName() { return ruleName; }
        public void setRuleName(String ruleName) { this.ruleName = ruleName; }
        public String getAction() { return action; }
        public void setAction(String action) { this.action = action; }
        public int getDirectPriority() { return directPriority; }
        public void setDirectPriority(int directPriority) {
            this.directPriority = directPriority;
            this.priority1Score = directPriority;
        }
        public int getPriority1Score() { return priority1Score; }
        public void setPriority1Score(int priority1Score) {
            this.priority1Score = priority1Score;
            this.directPriority = priority1Score;
        }
        public int getPriority2Score() { return priority2Score; }
        public void setPriority2Score(int priority2Score) {
            this.priority2Score = priority2Score;
            this.matchedConditionCount = priority2Score;
        }
        public String getPriorityLabel() { return priorityLabel; }
        public void setPriorityLabel(String priorityLabel) { this.priorityLabel = priorityLabel; }
        public int getScopeRank() { return scopeRank; }
        public void setScopeRank(int scopeRank) { this.scopeRank = scopeRank; }
        public int getMatchedConditionCount() { return matchedConditionCount; }
        public void setMatchedConditionCount(int matchedConditionCount) {
            this.matchedConditionCount = matchedConditionCount;
            this.priority2Score = matchedConditionCount;
        }
        public LocalDateTime getEffectiveStart() { return effectiveStart; }
        public void setEffectiveStart(LocalDateTime effectiveStart) { this.effectiveStart = effectiveStart; }
        public boolean isWinner() { return winner; }
        public void setWinner(boolean winner) { this.winner = winner; }
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }

    public Long getProductId() { return productId; }
    public void setProductId(Long productId) { this.productId = productId; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public boolean isVisible() { return visible; }
    public void setVisible(boolean visible) { this.visible = visible; }
    public String getDecisionSource() { return decisionSource; }
    public void setDecisionSource(String decisionSource) { this.decisionSource = decisionSource; }
    public Long getWinningRuleId() { return winningRuleId; }
    public void setWinningRuleId(Long winningRuleId) { this.winningRuleId = winningRuleId; }
    public String getWinningRuleName() { return winningRuleName; }
    public void setWinningRuleName(String winningRuleName) { this.winningRuleName = winningRuleName; }
    public String getWinningAction() { return winningAction; }
    public void setWinningAction(String winningAction) { this.winningAction = winningAction; }
    public String getResolvedContextSummary() { return resolvedContextSummary; }
    public void setResolvedContextSummary(String resolvedContextSummary) { this.resolvedContextSummary = resolvedContextSummary; }
    public List<MatchedRuleTrace> getMatchedRules() { return matchedRules; }
    public void setMatchedRules(List<MatchedRuleTrace> matchedRules) { this.matchedRules = matchedRules; }
}

