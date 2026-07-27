package com.anhtin.tmdt.backend.modules.agency.repository;

import com.anhtin.tmdt.backend.modules.agency.entity.AgencyAddressMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AgencyAddressMappingRepository extends JpaRepository<AgencyAddressMapping, Long> {
    List<AgencyAddressMapping> findByAgencyIdOrderByIsDefaultDescCreatedAtDesc(Long agencyId);
    Optional<AgencyAddressMapping> findByAgencyIdAndAddressId(Long agencyId, Long addressId);
}
