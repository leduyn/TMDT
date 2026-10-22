package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.TransporterSelectionLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransporterSelectionLogRepository extends JpaRepository<TransporterSelectionLog, Long> {
    List<TransporterSelectionLog> findByOrderIdOrderByCreatedAtDesc(Long orderId);
    List<TransporterSelectionLog> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}