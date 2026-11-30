package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DebtTransactionDTO {
    private Long id;
    private String transactionCode;
    private Long agencyId;
    private Long customerId;
    private String agencyCode;
    private String agencyName;
    private String customerCode;
    private String customerName;
    private DebtTransactionType transactionType;
    private DebtTypeCategory debtType;
    private String jobCategory;
    private Double amount;
    private ImpactType affectsRevenue;
    private ImpactType affectsCashInflow;
    private String agencyTypeSnapshot;
    private TransactionStatus status;
    private String content;
    private String rejectReason;
    private String paymentSourceType;
    private String bankName;
    private String bankAccountNumber;
    private String bankReferenceCode;
    private String receiptAttachmentUrl;
    private String allocationMode;
    private Long orderId;
    private Long targetDebtId;
    private Boolean isFromMobile;
    private LocalDateTime confirmedAt;
    private String confirmedBy;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static DebtTransactionDTO fromEntity(DebtTransaction t) {
        if (t == null) return null;
        return DebtTransactionDTO.builder()
                .id(t.getId())
                .transactionCode(t.getTransactionCode())
                .agencyId(t.getAgency() != null ? t.getAgency().getId() : null)
                .customerId(t.getCustomer() != null ? t.getCustomer().getId() : null)
                .agencyCode(t.getAgencyCode())
                .agencyName(t.getAgencyName())
                .customerCode(t.getCustomerCode())
                .customerName(t.getCustomerName())
                .transactionType(t.getTransactionType())
                .debtType(t.getDebtType())
                .jobCategory(t.getJobCategory())
                .amount(t.getAmount())
                .affectsRevenue(t.getAffectsRevenue())
                .affectsCashInflow(t.getAffectsCashInflow())
                .agencyTypeSnapshot(t.getAgencyTypeSnapshot())
                .status(t.getStatus())
                .content(t.getContent())
                .rejectReason(t.getRejectReason())
                .paymentSourceType(t.getPaymentSourceType())
                .bankName(t.getBankName())
                .bankAccountNumber(t.getBankAccountNumber())
                .bankReferenceCode(t.getBankReferenceCode())
                .receiptAttachmentUrl(t.getReceiptAttachmentUrl())
                .allocationMode(t.getAllocationMode())
                .orderId(t.getOrderId())
                .targetDebtId(t.getTargetDebtId())
                .isFromMobile(t.getIsFromMobile())
                .confirmedAt(t.getConfirmedAt())
                .confirmedBy(t.getConfirmedBy())
                .createdBy(t.getCreatedBy())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .build();
    }
}

