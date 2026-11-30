package com.anhtin.tmdt.backend.modules.loyalty.repository;

import com.anhtin.tmdt.backend.modules.loyalty.entity.CustomerBadge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CustomerBadgeRepository extends JpaRepository<CustomerBadge, Long> {

    @Query("SELECT cb FROM CustomerBadge cb WHERE cb.agency.id = :customerId")
    List<CustomerBadge> findByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT COUNT(cb) > 0 FROM CustomerBadge cb WHERE cb.agency.id = :customerId AND cb.badge.id = :badgeId")
    boolean existsByCustomerIdAndBadgeId(@Param("customerId") Long customerId, @Param("badgeId") String badgeId);
}
