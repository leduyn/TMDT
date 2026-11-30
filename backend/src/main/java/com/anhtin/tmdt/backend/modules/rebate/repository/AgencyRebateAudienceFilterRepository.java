package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateAudienceFilter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AgencyRebateAudienceFilterRepository extends JpaRepository<AgencyRebateAudienceFilter, Long> {
    Optional<AgencyRebateAudienceFilter> findByProgramId(Long programId);
}
