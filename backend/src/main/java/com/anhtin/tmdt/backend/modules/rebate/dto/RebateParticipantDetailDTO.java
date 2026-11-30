package com.anhtin.tmdt.backend.modules.rebate.dto;

import com.anhtin.tmdt.backend.modules.rebate.entity.RebatePaymentMethod;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateTransactionType;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class RebateParticipantDetailDTO {
    private RebateParticipantSummaryDTO summary;
    private List<LedgerItemDTO> ledger;
    private List<PaymentItemDTO> payments;

    @Data
    public static class LedgerItemDTO {
        private Long id;
        private Long orderId;
        private String orderCode;
        private LocalDateTime entryDate;
        private RebateTransactionType transactionType;
        private Double orderGrossAmount;
        private Double eligibleAmount;
        private Integer eligibleQuantity;
        private Double excludedAmount;
        private String excludedItemsDetail;
        private String buyerCode;
        private String buyerName;
        private String note;
    }

    @Data
    public static class PaymentItemDTO {
        private Long id;
        private RebatePaymentMethod paymentMethod;
        private Double amount;
        private Long debtTransactionId;
        private String paymentReference;
        private String note;
        private String approvedBy;
        private LocalDateTime approvedAt;
        private String status;
    }
}
