package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateProgram;
import com.anhtin.tmdt.backend.modules.rebate.entity.RebateProgramStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface AgencyRebateProgramRepository extends JpaRepository<AgencyRebateProgram, Long> {
    Optional<AgencyRebateProgram> findByCode(String code);

    List<AgencyRebateProgram> findByStatusAndActiveTrue(RebateProgramStatus status);

    @Query("SELECT p FROM AgencyRebateProgram p WHERE p.active = true AND p.status = 'ACTIVE' " +
           "AND :now >= p.startDate AND :now <= p.endDate")
    List<AgencyRebateProgram> findRunningPrograms(@Param("now") LocalDateTime now);
}
