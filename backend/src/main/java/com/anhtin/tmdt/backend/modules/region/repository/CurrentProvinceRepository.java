package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.CurrentProvince;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CurrentProvinceRepository extends JpaRepository<CurrentProvince, Long> {
    Optional<CurrentProvince> findByCode(Long code);
}
