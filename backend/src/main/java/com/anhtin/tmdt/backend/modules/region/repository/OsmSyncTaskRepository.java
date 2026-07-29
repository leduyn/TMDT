package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.OsmSyncTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OsmSyncTaskRepository extends JpaRepository<OsmSyncTask, Long> {
    List<OsmSyncTask> findAllByOrderByProvinceCodeAsc();
    Optional<OsmSyncTask> findByProvinceCode(Long provinceCode);
}
