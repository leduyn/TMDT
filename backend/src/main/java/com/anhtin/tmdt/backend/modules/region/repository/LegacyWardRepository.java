package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.LegacyWard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface LegacyWardRepository extends JpaRepository<LegacyWard, Long> {
    Optional<LegacyWard> findByCode(Long code);
    List<LegacyWard> findByDistrictId(Long districtId);
}
