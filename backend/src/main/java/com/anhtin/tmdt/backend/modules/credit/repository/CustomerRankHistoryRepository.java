package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.CustomerRankHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CustomerRankHistoryRepository extends JpaRepository<CustomerRankHistory, Long>, JpaSpecificationExecutor<CustomerRankHistory> {

    List<CustomerRankHistory> findByAgencyIdOrderByChangedAtDesc(Long agencyId);
}

