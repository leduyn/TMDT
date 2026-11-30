package com.anhtin.tmdt.backend.modules.order.repository;

import com.anhtin.tmdt.backend.modules.order.entity.ShippingRefundPolicy;
import com.anhtin.tmdt.backend.modules.order.entity.ShippingRefundPolicyStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ShippingRefundPolicyRepository extends JpaRepository<ShippingRefundPolicy, Long> {

    List<ShippingRefundPolicy> findByStatus(ShippingRefundPolicyStatus status);

    @Query("SELECT p FROM ShippingRefundPolicy p WHERE p.status = 'ACTIVE' " +
           "AND p.effectiveFrom <= :now " +
           "AND (p.effectiveTo IS NULL OR p.effectiveTo >= :now) " +
           "AND (p.targetRank = :targetRank OR p.targetRank = 'ALL')")
    List<ShippingRefundPolicy> findActivePoliciesForRank(@Param("targetRank") String targetRank, @Param("now") LocalDateTime now);

    @Query("SELECT p FROM ShippingRefundPolicy p WHERE p.status = 'PENDING' AND p.effectiveFrom <= :now")
    List<ShippingRefundPolicy> findPendingPoliciesReadyToActivate(@Param("now") LocalDateTime now);
}

