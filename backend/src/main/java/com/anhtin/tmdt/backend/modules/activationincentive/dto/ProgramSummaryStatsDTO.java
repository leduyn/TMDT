package com.anhtin.tmdt.backend.modules.activationincentive.dto;

public class ProgramSummaryStatsDTO {
    private long totalParticipants;        // Tổng KH tham gia
    private long totalAchieved;            // Tổng KH đạt ưu đãi
    private long totalOrders;              // Tổng số đơn tham gia
    private double totalAccumulatedRevenue;// Tổng DT tích lũy
    private double totalEstimatedReward;   // Tổng ưu đãi tạm tính
    private double totalEligibleReward;    // Tổng ưu đãi được hưởng
    private double totalPaidReward;        // Tổng ưu đãi đã chi
    private double totalPendingReward;     // Tổng ưu đãi chờ chi

    public ProgramSummaryStatsDTO() {}

    public long getTotalParticipants() { return totalParticipants; }
    public void setTotalParticipants(long totalParticipants) { this.totalParticipants = totalParticipants; }

    public long getTotalAchieved() { return totalAchieved; }
    public void setTotalAchieved(long totalAchieved) { this.totalAchieved = totalAchieved; }

    public long getTotalOrders() { return totalOrders; }
    public void setTotalOrders(long totalOrders) { this.totalOrders = totalOrders; }

    public double getTotalAccumulatedRevenue() { return totalAccumulatedRevenue; }
    public void setTotalAccumulatedRevenue(double totalAccumulatedRevenue) { this.totalAccumulatedRevenue = totalAccumulatedRevenue; }

    public double getTotalEstimatedReward() { return totalEstimatedReward; }
    public void setTotalEstimatedReward(double totalEstimatedReward) { this.totalEstimatedReward = totalEstimatedReward; }

    public double getTotalEligibleReward() { return totalEligibleReward; }
    public void setTotalEligibleReward(double totalEligibleReward) { this.totalEligibleReward = totalEligibleReward; }

    public double getTotalPaidReward() { return totalPaidReward; }
    public void setTotalPaidReward(double totalPaidReward) { this.totalPaidReward = totalPaidReward; }

    public double getTotalPendingReward() { return totalPendingReward; }
    public void setTotalPendingReward(double totalPendingReward) { this.totalPendingReward = totalPendingReward; }
}
