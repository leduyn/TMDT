package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.CurrentWard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CurrentWardRepository extends JpaRepository<CurrentWard, Long> {
    Optional<CurrentWard> findByCode(Long code);
    List<CurrentWard> findByProvinceId(Long provinceId);
}
