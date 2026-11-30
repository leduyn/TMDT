package com.anhtin.tmdt.backend.modules.order.repository;

import com.anhtin.tmdt.backend.modules.order.entity.ShippingRefundPolicyHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ShippingRefundPolicyHistoryRepository extends JpaRepository<ShippingRefundPolicyHistory, Long> {
    List<ShippingRefundPolicyHistory> findByPolicyIdOrderByCreatedAtDesc(Long policyId);
}

