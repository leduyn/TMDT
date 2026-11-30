package com.anhtin.tmdt.backend.modules.rebate.dto;

import com.anhtin.tmdt.backend.modules.rebate.entity.RebatePaymentMethod;
import lombok.Data;

@Data
public class RebatePayoutRequestDTO {
    private Long participantId;
    private Double amount; // null = thanh toán toàn bộ estimatedRebateAmount - paidAmount
    private RebatePaymentMethod paymentMethod = RebatePaymentMethod.DEBT_DEDUCTION;
    private String paymentReference;
    private String note;
}
