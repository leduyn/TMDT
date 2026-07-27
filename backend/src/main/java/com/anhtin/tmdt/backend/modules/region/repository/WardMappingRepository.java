package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.WardMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface WardMappingRepository extends JpaRepository<WardMapping, Long> {
    List<WardMapping> findByLegacyWardId(Long legacyWardId);
    List<WardMapping> findByCurrentWardId(Long currentWardId);
    Optional<WardMapping> findByLegacyWardIdAndCurrentWardId(Long legacyWardId, Long currentWardId);
}
