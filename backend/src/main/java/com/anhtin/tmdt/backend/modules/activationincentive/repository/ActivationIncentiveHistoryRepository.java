package com.anhtin.tmdt.backend.modules.activationincentive.repository;

import com.anhtin.tmdt.backend.modules.activationincentive.entity.ActivationIncentiveHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ActivationIncentiveHistoryRepository extends JpaRepository<ActivationIncentiveHistory, Long> {

    List<ActivationIncentiveHistory> findByProgramIdOrderByVersionNumberDesc(Long programId);
}
