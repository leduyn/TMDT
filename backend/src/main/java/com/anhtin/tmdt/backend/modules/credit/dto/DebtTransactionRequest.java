package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.DebtTransactionType;
import com.anhtin.tmdt.backend.modules.credit.entity.DebtTypeCategory;
import com.anhtin.tmdt.backend.modules.credit.entity.ImpactType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DebtTransactionRequest {
    private String transactionCode; // optional Bravo code
    private Long agencyId;          // bắt buộc
    private Long customerId;        // người mua (nếu null -> NM là chính KH)
    private DebtTransactionType transactionType; // PAYMENT, ADJUSTMENT, SURCHARGE
    private DebtTypeCategory debtType;           // ORDER_DEBT, INCREASE_DEBT, DECREASE_DEBT
    private String jobCategory;
    private Double amount;                       // > 0
    private ImpactType affectsRevenue;           // NONE, INCREASE, DECREASE
    private ImpactType affectsCashInflow;        // NONE, INCREASE, DECREASE
    private String content;

    // Nguồn thanh toán & Đối soát chi tiết
    private String paymentSourceType;            // BANK_TRANSFER, CASH, GUARANTEE_OFFSET, PREPAID_CREDIT, A_COIN
    private String bankName;
    private String bankAccountNumber;
    private String bankReferenceCode;
    private String receiptAttachmentUrl;
    private String allocationMode;               // FIFO, SPECIFIC
    private java.util.List<Long> specificDebtIds; // Danh sách ID nợ cần trả nếu allocationMode = SPECIFIC
}

