package com.anhtin.tmdt.backend.modules.loyalty.repository;

import com.anhtin.tmdt.backend.modules.loyalty.entity.LoyaltyPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface LoyaltyPointRepository extends JpaRepository<LoyaltyPoint, Long> {

    @Query("SELECT lp FROM LoyaltyPoint lp WHERE lp.agency.id = :agencyId")
    Optional<LoyaltyPoint> findByAgencyId(@Param("agencyId") Long agencyId);

    @Query("SELECT lp FROM LoyaltyPoint lp WHERE lp.agency.id = :customerId")
    Optional<LoyaltyPoint> findByCustomerId(@Param("customerId") Long customerId);
}
