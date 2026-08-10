package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.OsmSyncTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface OsmSyncTaskRepository extends JpaRepository<OsmSyncTask, Long> {
    List<OsmSyncTask> findAllByOrderByProvinceCodeAsc();
    List<OsmSyncTask> findByProvinceCodeOrderByTaskOrderAsc(Long provinceCode);
    Optional<OsmSyncTask> findByProvinceCode(Long provinceCode);
    Optional<OsmSyncTask> findByProvinceCodeAndDistrictCode(Long provinceCode, Long districtCode);
    List<OsmSyncTask> findByStatusInOrderByTaskOrderAsc(List<String> statuses);

    @Modifying
    @Transactional
    @Query("UPDATE OsmSyncTask t SET t.status = 'CANCELLED' WHERE t.provinceCode = :provinceCode AND t.status <> 'CANCELLED'")
    int cancelByProvinceCode(@Param("provinceCode") Long provinceCode);

    @Modifying
    @Transactional
    @Query("UPDATE OsmSyncTask t SET t.status = 'CANCELLED' WHERE t.provinceCode = :provinceCode AND t.districtCode = :districtCode AND t.status <> 'CANCELLED'")
    int cancelByProvinceAndDistrict(@Param("provinceCode") Long provinceCode, @Param("districtCode") Long districtCode);
}
