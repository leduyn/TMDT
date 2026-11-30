package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebatePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgencyRebatePaymentRepository extends JpaRepository<AgencyRebatePayment, Long> {
    List<AgencyRebatePayment> findByParticipantIdOrderByApprovedAtDesc(Long participantId);
}
