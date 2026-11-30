package com.anhtin.tmdt.backend.modules.activationincentive.repository;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveLedgerEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ActivationIncentiveLedgerEntryRepository extends JpaRepository<ActivationIncentiveLedgerEntry, Long> {

    List<ActivationIncentiveLedgerEntry> findByParticipantIdOrderByEntryDateAsc(Long participantId);

    Page<ActivationIncentiveLedgerEntry> findByParticipantIdOrderByEntryDateAsc(Long participantId, Pageable pageable);

    List<ActivationIncentiveLedgerEntry> findByAgencyIdOrderByEntryDateAsc(Long agencyId);

    boolean existsByOrderIdAndType(Long orderId, com.anhtin.tmdt.backend.modules.activationincentive.entity.IncentiveLedgerType type);
}
