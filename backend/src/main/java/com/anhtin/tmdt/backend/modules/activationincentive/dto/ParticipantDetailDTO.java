package com.anhtin.tmdt.backend.modules.activationincentive.dto;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.IncentiveLedgerType;
import java.time.LocalDateTime;
import java.util.List;

public class ParticipantDetailDTO {
    private ParticipantStatsDTO participant;
    private List<LedgerItemDTO> ledgerEntries;

    public ParticipantDetailDTO() {}

    public ParticipantStatsDTO getParticipant() { return participant; }
    public void setParticipant(ParticipantStatsDTO participant) { this.participant = participant; }

    public List<LedgerItemDTO> getLedgerEntries() { return ledgerEntries; }
    public void setLedgerEntries(List<LedgerItemDTO> ledgerEntries) { this.ledgerEntries = ledgerEntries; }

    public static class LedgerItemDTO {
        private Long id;
        private LocalDateTime entryDate;
        private IncentiveLedgerType type;
        private String typeLabel;
        private Long orderId;
        private String orderCode;
        private Long debtTransactionId;
        private String debtCode;
        private Double amount;
        private Double accumulatedRevenueSnapshot;
        private String buyerCode;
        private String buyerName;
        private String note;

        public LedgerItemDTO() {}

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public LocalDateTime getEntryDate() { return entryDate; }
        public void setEntryDate(LocalDateTime entryDate) { this.entryDate = entryDate; }

        public IncentiveLedgerType getType() { return type; }
        public void setType(IncentiveLedgerType type) { this.type = type; }

        public String getTypeLabel() { return typeLabel; }
        public void setTypeLabel(String typeLabel) { this.typeLabel = typeLabel; }

        public Long getOrderId() { return orderId; }
        public void setOrderId(Long orderId) { this.orderId = orderId; }

        public String getOrderCode() { return orderCode; }
        public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

        public Long getDebtTransactionId() { return debtTransactionId; }
        public void setDebtTransactionId(Long debtTransactionId) { this.debtTransactionId = debtTransactionId; }

        public String getDebtCode() { return debtCode; }
        public void setDebtCode(String debtCode) { this.debtCode = debtCode; }

        public Double getAmount() { return amount; }
        public void setAmount(Double amount) { this.amount = amount; }

        public Double getAccumulatedRevenueSnapshot() { return accumulatedRevenueSnapshot; }
        public void setAccumulatedRevenueSnapshot(Double accumulatedRevenueSnapshot) { this.accumulatedRevenueSnapshot = accumulatedRevenueSnapshot; }

        public String getBuyerCode() { return buyerCode; }
        public void setBuyerCode(String buyerCode) { this.buyerCode = buyerCode; }

        public String getBuyerName() { return buyerName; }
        public void setBuyerName(String buyerName) { this.buyerName = buyerName; }

        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }
}
