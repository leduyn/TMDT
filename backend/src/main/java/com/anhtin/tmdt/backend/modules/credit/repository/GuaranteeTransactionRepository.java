package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.GuaranteeTransaction;
import com.anhtin.tmdt.backend.modules.credit.entity.TransactionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GuaranteeTransactionRepository extends JpaRepository<GuaranteeTransaction, Long>, JpaSpecificationExecutor<GuaranteeTransaction> {

    Optional<GuaranteeTransaction> findByTransactionCode(String transactionCode);

    List<GuaranteeTransaction> findByAgencyId(Long agencyId);

    List<GuaranteeTransaction> findByStatus(TransactionStatus status);

    @Query("SELECT MAX(g.id) FROM GuaranteeTransaction g")
    Long getMaxId();
}

