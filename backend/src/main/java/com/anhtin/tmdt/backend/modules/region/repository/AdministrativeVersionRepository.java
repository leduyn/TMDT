package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.AdministrativeVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface AdministrativeVersionRepository extends JpaRepository<AdministrativeVersion, Long> {
    Optional<AdministrativeVersion> findByVersionCode(String versionCode);
    Optional<AdministrativeVersion> findFirstByActiveTrueOrderByEffectiveDateDesc();
}
