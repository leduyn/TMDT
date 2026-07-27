package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.ProvinceMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProvinceMappingRepository extends JpaRepository<ProvinceMapping, Long> {
    List<ProvinceMapping> findByLegacyProvinceId(Long legacyProvinceId);
    List<ProvinceMapping> findByCurrentProvinceId(Long currentProvinceId);
    Optional<ProvinceMapping> findByLegacyProvinceIdAndCurrentProvinceId(Long legacyProvinceId, Long currentProvinceId);
}
