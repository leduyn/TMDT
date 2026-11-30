package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.AgencyDebt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AgencyDebtRepository extends JpaRepository<AgencyDebt, Long>, JpaSpecificationExecutor<AgencyDebt> {
    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId ORDER BY d.recordingDate DESC")
    List<AgencyDebt> findByAgencyIdOrderByRecordingDateDesc(@Param("agencyId") Long agencyId);
    @Query("SELECT d FROM AgencyDebt d WHERE d.order.id = :orderId")
    List<AgencyDebt> findByOrderId(@Param("orderId") Long orderId);
    List<AgencyDebt> findAllByOrderByRecordingDateDesc();

    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.recordingDate BETWEEN :startDate AND :endDate AND d.debtCode NOT LIKE 'PAY-%' ORDER BY d.recordingDate ASC")
    List<AgencyDebt> findByAgencyIdAndRecordingDateBetween(@Param("agencyId") Long agencyId, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    @Query("SELECT d FROM AgencyDebt d WHERE d.recordingDate BETWEEN :startDate AND :endDate AND d.debtCode NOT LIKE 'PAY-%' ORDER BY d.recordingDate ASC")
    List<AgencyDebt> findByRecordingDateBetween(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id IN :agencyIds AND d.recordingDate BETWEEN :startDate AND :endDate AND d.debtCode NOT LIKE 'PAY-%' ORDER BY d.agency.id, d.recordingDate ASC")
    List<AgencyDebt> findByAgencyIdsAndRecordingDateBetween(@Param("agencyIds") List<Long> agencyIds, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    // Tìm các khoản nợ còn phải thu của cặp KH - NM theo thứ tự thời gian đến hạn (cuốn chiếu)
    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.customer.id = :customerId AND d.remainingToCollect > 0 ORDER BY d.dueDate ASC, d.recordingDate ASC")
    List<AgencyDebt> findUnpaidByAgencyAndCustomer(@Param("agencyId") Long agencyId, @Param("customerId") Long customerId);

    // Tìm các khoản nợ Tôi mua (customer is null) còn phải thu
    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.customer IS NULL AND d.remainingToCollect > 0 ORDER BY d.dueDate ASC, d.recordingDate ASC")
    List<AgencyDebt> findUnpaidForAgencySelf(@Param("agencyId") Long agencyId);

    // Tìm các khoản nợ của đại lý đến hạn hoặc quá hạn tính đến thời điểm cutoff
    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.remainingToCollect > 0 AND d.dueDate <= :cutoff ORDER BY d.dueDate ASC")
    List<AgencyDebt> findDueOrOverdueDebts(@Param("agencyId") Long agencyId, @Param("cutoff") LocalDateTime cutoff);

    // Tìm các khoản có Người mua nợ Khách hàng (buyerDebtToCustomer > 0)
    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.customer.id = :customerId AND d.buyerDebtToCustomer > 0 ORDER BY d.recordingDate ASC")
    List<AgencyDebt> findBuyerDebtsToRestore(@Param("agencyId") Long agencyId, @Param("customerId") Long customerId);

    @Query("SELECT d FROM AgencyDebt d WHERE d.customer.id = :customerId OR (d.customer IS NULL AND d.order.customer.id = :customerId) ORDER BY d.recordingDate DESC")
    List<AgencyDebt> findByCustomerIdOrderByRecordingDateDesc(@Param("customerId") Long customerId);

    @Query("SELECT COALESCE(SUM(d.remainingToCollect), 0.0) FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.remainingToCollect > 0")
    Double sumTotalRemainingByAgency(@Param("agencyId") Long agencyId);

    @Query("SELECT d FROM AgencyDebt d WHERE d.agency.id = :agencyId AND d.remainingToCollect > 0 ORDER BY d.dueDate ASC, d.recordingDate ASC")
    List<AgencyDebt> findAllUnpaidByAgency(@Param("agencyId") Long agencyId);
}
