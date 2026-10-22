package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.CustomerTransporterUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerTransporterUsageRepository extends JpaRepository<CustomerTransporterUsage, Long> {
    Optional<CustomerTransporterUsage> findByCustomerIdAndTransporterIdAndCreatedById(Long customerId, Long transporterId, Long createdById);

    List<CustomerTransporterUsage> findByCustomerId(Long customerId);

    List<CustomerTransporterUsage> findByTransporterIdOrderByLastUsedAtDesc(Long transporterId);

    @Query("SELECT u FROM CustomerTransporterUsage u WHERE u.customerId = :customerId AND u.transporterId IN :transporterIds " +
           "AND (:createdById IS NULL OR u.createdById = :createdById)")
    List<CustomerTransporterUsage> findByCustomerAndTransporters(@Param("customerId") Long customerId,
                                                                 @Param("transporterIds") List<Long> transporterIds,
                                                                 @Param("createdById") Long createdById);

    @Query("SELECT u FROM CustomerTransporterUsage u WHERE u.customerId = :customerId " +
           "AND (:createdById IS NULL OR u.createdById = :createdById) ORDER BY u.usageCount DESC, u.lastUsedAt DESC")
    List<CustomerTransporterUsage> findUsageForCustomer(@Param("customerId") Long customerId,
                                                        @Param("createdById") Long createdById);
}