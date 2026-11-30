package com.anhtin.tmdt.backend.modules.rebate.repository;

import com.anhtin.tmdt.backend.modules.rebate.entity.AgencyRebateTier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AgencyRebateTierRepository extends JpaRepository<AgencyRebateTier, Long> {
    List<AgencyRebateTier> findByProgramIdOrderByTierIndexAsc(Long programId);
}
