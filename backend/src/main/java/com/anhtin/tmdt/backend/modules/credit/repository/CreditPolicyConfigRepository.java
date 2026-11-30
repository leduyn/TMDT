package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.CreditPolicyConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CreditPolicyConfigRepository extends JpaRepository<CreditPolicyConfig, Long> {
    Optional<CreditPolicyConfig> findByPolicyKey(String policyKey);
    Optional<CreditPolicyConfig> findFirstByIsActiveTrue();
}
