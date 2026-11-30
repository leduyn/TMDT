package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.FinancialAuditLedger;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FinancialAuditLedgerRepository extends JpaRepository<FinancialAuditLedger, Long>, JpaSpecificationExecutor<FinancialAuditLedger> {

    Page<FinancialAuditLedger> findByPeriodMonth(String periodMonth, Pageable pageable);

    List<FinancialAuditLedger> findByRefTypeAndRefId(String refType, Long refId);

    boolean existsByRefTypeAndRefId(String refType, Long refId);
}

