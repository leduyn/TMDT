package com.anhtin.tmdt.backend.modules.activationincentive.repository;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveParticipant;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProcessingStatus;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ValidityStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ActivationIncentiveParticipantRepository extends JpaRepository<ActivationIncentiveParticipant, Long> {

    Optional<ActivationIncentiveParticipant> findByAgencyId(Long agencyId);

    boolean existsByAgencyId(Long agencyId);

    List<ActivationIncentiveParticipant> findByProgramId(Long programId);

    Page<ActivationIncentiveParticipant> findByProgramId(Long programId, Pageable pageable);

    @Query("SELECT p FROM ActivationIncentiveParticipant p WHERE p.program.id = :programId " +
           "AND (:processingStatus IS NULL OR p.processingStatus = :processingStatus) " +
           "AND (:validityStatus IS NULL OR p.validityStatus = :validityStatus) " +
           "AND (:search IS NULL OR LOWER(p.agency.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(p.agency.code) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<ActivationIncentiveParticipant> searchParticipants(
            @Param("programId") Long programId,
            @Param("processingStatus") ProcessingStatus processingStatus,
            @Param("validityStatus") ValidityStatus validityStatus,
            @Param("search") String search,
            Pageable pageable);

    @Query("SELECT p FROM ActivationIncentiveParticipant p WHERE p.processingStatus = 'ACCUMULATING' AND p.endDate < :today")
    List<ActivationIncentiveParticipant> findExpiredAccumulatingParticipants(@Param("today") LocalDate today);

    @Query("SELECT p FROM ActivationIncentiveParticipant p WHERE p.processingStatus = 'ACCUMULATING' AND p.endDate = :today")
    List<ActivationIncentiveParticipant> findEndingTodayParticipants(@Param("today") LocalDate today);

    @Query("SELECT COUNT(p) FROM ActivationIncentiveParticipant p WHERE p.program.id = :programId AND p.validityStatus = 'ACTIVE'")
    long countActiveByProgramId(@Param("programId") Long programId);

    @Query("SELECT COUNT(p) FROM ActivationIncentiveParticipant p WHERE p.program.id = :programId AND p.validityStatus = 'EXPIRED'")
    long countExpiredByProgramId(@Param("programId") Long programId);
}
