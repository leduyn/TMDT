package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.LegacyDistrict;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface LegacyDistrictRepository extends JpaRepository<LegacyDistrict, Long> {
    Optional<LegacyDistrict> findByCode(Long code);
    List<LegacyDistrict> findByProvinceId(Long provinceId);

    @Query("SELECT d FROM LegacyDistrict d JOIN d.province p WHERE p.code = :provinceCode ORDER BY d.code")
    List<LegacyDistrict> findByProvinceCode(@Param("provinceCode") Long provinceCode);
}
