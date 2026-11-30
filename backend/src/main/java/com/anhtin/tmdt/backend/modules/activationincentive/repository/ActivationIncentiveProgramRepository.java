package com.anhtin.tmdt.backend.modules.activationincentive.repository;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveProgram;
import com.anhtin.tmdt.backend.modules.activationincentive.entity.ProgramStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ActivationIncentiveProgramRepository extends JpaRepository<ActivationIncentiveProgram, Long> {

    Optional<ActivationIncentiveProgram> findByCode(String code);

    List<ActivationIncentiveProgram> findByStatus(ProgramStatus status);

    List<ActivationIncentiveProgram> findByStatusIn(List<ProgramStatus> statuses);

    @Query("SELECT p FROM ActivationIncentiveProgram p WHERE p.status = 'ACTIVATED' AND p.startDate <= :now")
    List<ActivationIncentiveProgram> findProgramsToActivate(@Param("now") LocalDateTime now);

    @Query("SELECT p FROM ActivationIncentiveProgram p WHERE p.status = 'RUNNING' AND p.endDate IS NOT NULL AND p.endDate <= :now")
    List<ActivationIncentiveProgram> findProgramsToStop(@Param("now") LocalDateTime now);

    @Query("SELECT COUNT(p) FROM ActivationIncentiveProgram p")
    long countTotalPrograms();

    @Query("SELECT p FROM ActivationIncentiveProgram p WHERE p.status = 'RUNNING' ORDER BY p.createdAt DESC")
    List<ActivationIncentiveProgram> findRunningPrograms();
}
