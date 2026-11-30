package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateLedgerEntry;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateTransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgencyRebateLedgerEntryRepository extends JpaRepository<AgencyRebateLedgerEntry, Long> {
    List<AgencyRebateLedgerEntry> findByParticipantIdOrderByEntryDateDesc(Long participantId);

    boolean existsByParticipantIdAndOrderIdAndTransactionType(Long participantId, Long orderId, RebateTransactionType transactionType);
}
