package com.anhtin.tmdt.backend.modules.loyalty.repository;

import com.anhtin.tmdt.backend.modules.loyalty.entity.CustomerCertificate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CustomerCertificateRepository extends JpaRepository<CustomerCertificate, Long> {

    @Query("SELECT cc FROM CustomerCertificate cc WHERE cc.agency.id = :customerId ORDER BY cc.earnedAt DESC")
    List<CustomerCertificate> findByCustomerIdOrderByEarnedAtDesc(@Param("customerId") Long customerId);
}
