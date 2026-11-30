package com.anhtin.tmdt.backend.modules.credit.dto;

import com.anhtin.tmdt.backend.modules.credit.entity.GuaranteeJobCategory;
import com.anhtin.tmdt.backend.modules.credit.entity.GuaranteeTransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GuaranteeTransactionRequest {
    private String transactionCode; // optional Bravo code
    private Long agencyId;          // bắt buộc
    private Long customerId;        // người mua (nếu có)
    private GuaranteeTransactionType transactionType; // INCREASE_TBL, DECREASE_TBL
    private GuaranteeJobCategory jobCategory;         // DEPOSIT, ADJUST_DECREASE, REFUND
    private Double amount;                            // > 0
    private String content;
}

