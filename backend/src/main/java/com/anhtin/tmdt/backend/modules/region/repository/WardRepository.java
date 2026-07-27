package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.Ward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

import java.util.Optional;

@Repository
public interface WardRepository extends JpaRepository<Ward, Long> {
    List<Ward> findByIdIn(List<Long> ids);
    Optional<Ward> findByCode(Long code);
    List<Ward> findByProvinceIdIn(List<Long> provinceIds);
    List<Ward> findByCodeIn(List<Long> codes);
    List<Ward> findByProvinceId(Long provinceId);
    List<Ward> findByProvinceIdAndDistrictName(Long provinceId, String districtName);
    List<Ward> findByDistrictName(String districtName);

    @Query("SELECT DISTINCT w.districtName FROM Ward w WHERE w.province.id = :provinceId AND w.districtName IS NOT NULL ORDER BY w.districtName")
    List<String> findDistinctDistrictNamesByProvinceId(Long provinceId);
}
