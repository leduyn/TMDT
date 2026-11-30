package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.DebtPaymentAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DebtPaymentAllocationRepository extends JpaRepository<DebtPaymentAllocation, Long> {

    @Query("SELECT a FROM DebtPaymentAllocation a WHERE a.transaction.id = :transactionId ORDER BY a.createdAt DESC")
    List<DebtPaymentAllocation> findByTransactionId(@Param("transactionId") Long transactionId);

    @Query("SELECT a FROM DebtPaymentAllocation a WHERE a.debt.id = :debtId ORDER BY a.createdAt DESC")
    List<DebtPaymentAllocation> findByDebtId(@Param("debtId") Long debtId);

    @Query("SELECT a FROM DebtPaymentAllocation a WHERE a.order.id = :orderId ORDER BY a.createdAt DESC")
    List<DebtPaymentAllocation> findByOrderId(@Param("orderId") Long orderId);

    @Query("SELECT a FROM DebtPaymentAllocation a WHERE a.debt.agency.id = :agencyId ORDER BY a.createdAt DESC")
    List<DebtPaymentAllocation> findByAgencyId(@Param("agencyId") Long agencyId);

    @Query("SELECT a.paymentSourceType, SUM(a.allocatedAmount) FROM DebtPaymentAllocation a GROUP BY a.paymentSourceType")
    List<Object[]> sumAmountByPaymentSource();
}
