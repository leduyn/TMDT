package com.anhtin.tmdt.backend.modules.agency.repository;

import com.anhtin.tmdt.backend.modules.agency.entity.AgencyStaff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AgencyStaffRepository extends JpaRepository<AgencyStaff, Long> {
    Optional<AgencyStaff> findByPhone(String phone);
    List<AgencyStaff> findByAgencyIdOrderByCreatedAtDesc(Long agencyId);
    boolean existsByPhone(String phone);
    boolean existsByPhoneAndIdNot(String phone, Long id);
}
