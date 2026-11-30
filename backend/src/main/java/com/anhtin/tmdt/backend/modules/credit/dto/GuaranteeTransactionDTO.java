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
public class GuaranteeTransactionDTO {
    private Long id;
    private String transactionCode;
    private Long agencyId;
    private Long customerId;
    private String agencyCode;
    private String agencyName;
    private String customerCode;
    private String customerName;
    private String debtCode;
    private GuaranteeTransactionType transactionType;
    private GuaranteeJobCategory jobCategory;
    private Double amount;
    private ImpactType affectsCashInflow;
    private String content;
    private TransactionStatus status;
    private String rejectReason;
    private LocalDateTime confirmedAt;
    private String confirmedBy;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static GuaranteeTransactionDTO fromEntity(GuaranteeTransaction g) {
        if (g == null) return null;
        return GuaranteeTransactionDTO.builder()
                .id(g.getId())
                .transactionCode(g.getTransactionCode())
                .agencyId(g.getAgency() != null ? g.getAgency().getId() : null)
                .customerId(g.getCustomer() != null ? g.getCustomer().getId() : null)
                .agencyCode(g.getAgencyCode())
                .agencyName(g.getAgencyName())
                .customerCode(g.getCustomerCode())
                .customerName(g.getCustomerName())
                .debtCode(g.getDebtCode())
                .transactionType(g.getTransactionType())
                .jobCategory(g.getJobCategory())
                .amount(g.getAmount())
                .affectsCashInflow(g.getAffectsCashInflow())
                .content(g.getContent())
                .status(g.getStatus())
                .rejectReason(g.getRejectReason())
                .confirmedAt(g.getConfirmedAt())
                .confirmedBy(g.getConfirmedBy())
                .createdBy(g.getCreatedBy())
                .createdAt(g.getCreatedAt())
                .updatedAt(g.getUpdatedAt())
                .build();
    }
}

