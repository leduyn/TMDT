package com.anhtin.tmdt.backend.modules.credit.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreditBreakdownDTO {
    private Long agencyId;
    private String agencyName;
    private String agencyCode;
    private String agencyType;

    private double creditLimit;              // Hạn mức tín dụng cấp (HMN)
    private double totalDepositedAmount;      // Tổng nạp ký quỹ (Tích lũy tiền đã nạp)
    private double vtcAvailable;             // Ví ký quỹ khả dụng (Số dư TBL hiện có)
    private double vtcHold;                  // Ví ký quỹ tạm giữ (do Người mua nợ quá hạn)
    private double totalDebt;                // Dư nợ của Đại lý
    private double guaranteeDebt;            // Nợ bảo lãnh Người mua (chưa quá hạn)
    private double pendingOrdersAmount;      // Đơn hàng đang giữ hạn mức
    private double excessPayments;           // Thanh toán dư (dư có)
    private double hmkd;                     // Hạn mức khả dụng hiện tại

    private int gracePeriodDays;             // Số ngày ân hạn nợ quá hạn
    private double dailyOverdueInterestRate; // Lãi suất phạt quá hạn (%/ngày)

    private List<PendingOrderInfo> pendingOrdersList = new ArrayList<>();
    private List<DebtItemInfo> overdueDebtsList = new ArrayList<>();
    private List<DebtItemInfo> gracePeriodDebtsList = new ArrayList<>();
    private List<SettledDebtInfo> settledDebtsList = new ArrayList<>();
    private String formulaExplanation;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SettledDebtInfo {
        private Long id;
        private String debtCode;
        private Long orderId;
        private String orderCode;
        private String jobCategory;
        private double originalValue;
        private double paidValue;
        private double guaranteeOffsetValue;
        private double remainingToCollect;
        private LocalDateTime recordingDate;
        private LocalDateTime paymentDate;
        private String settlementType; // "THANH_TOÁN", "CẤN_TRỪ_TBL", "DƯ_CÓ_NẠP_TIỀN"
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PendingOrderInfo {
        private Long id;
        private String orderCode;
        private LocalDateTime orderDate;
        private String status;
        private double totalAmount;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DebtItemInfo {
        private Long id;
        private String debtCode;
        private String jobCategory;
        private LocalDateTime recordingDate;
        private LocalDateTime dueDate;
        private double remainingToCollect;
        private long daysOverdue;
        private boolean inGracePeriod;
    }
}
