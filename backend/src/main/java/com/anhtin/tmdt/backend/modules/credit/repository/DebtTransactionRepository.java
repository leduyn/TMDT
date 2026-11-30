package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.DebtTransaction;
import com.anhtin.tmdt.backend.modules.credit.entity.TransactionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DebtTransactionRepository extends JpaRepository<DebtTransaction, Long>, JpaSpecificationExecutor<DebtTransaction> {

    Optional<DebtTransaction> findByTransactionCode(String transactionCode);

    @Query("SELECT d FROM DebtTransaction d WHERE d.agency.id = :agencyId")
    List<DebtTransaction> findByAgencyId(@Param("agencyId") Long agencyId);

    @Query("SELECT d FROM DebtTransaction d WHERE d.agency.id = :agencyId AND d.customer.id = :customerId")
    List<DebtTransaction> findByAgencyIdAndCustomerId(@Param("agencyId") Long agencyId, @Param("customerId") Long customerId);

    List<DebtTransaction> findByStatus(TransactionStatus status);

    @Query("SELECT MAX(d.id) FROM DebtTransaction d")
    Long getMaxId();
}

