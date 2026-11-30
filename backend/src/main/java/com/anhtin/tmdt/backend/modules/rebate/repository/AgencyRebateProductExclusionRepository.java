package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateProductExclusion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgencyRebateProductExclusionRepository extends JpaRepository<AgencyRebateProductExclusion, Long> {
    List<AgencyRebateProductExclusion> findByProgramId(Long programId);
}
