package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateParticipant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AgencyRebateParticipantRepository extends JpaRepository<AgencyRebateParticipant, Long> {
    Optional<AgencyRebateParticipant> findByProgramIdAndAgencyId(Long programId, Long agencyId);

    List<AgencyRebateParticipant> findByProgramId(Long programId);

    List<AgencyRebateParticipant> findByAgencyId(Long agencyId);

    @Query("SELECT p FROM AgencyRebateParticipant p WHERE p.agency.id = :agencyId AND p.program.active = true AND p.program.status = 'ACTIVE'")
    List<AgencyRebateParticipant> findActiveByAgencyId(@Param("agencyId") Long agencyId);
}
