package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.Transporter;
import com.anhtin.tmdt.backend.modules.transporter.entity.TransporterStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransporterRepository extends JpaRepository<Transporter, Long> {
    Optional<Transporter> findByCode(String code);
    boolean existsByCode(String code);
    List<Transporter> findByStatus(TransporterStatus status);
    List<Transporter> findByNameContainingIgnoreCaseOrCodeContainingIgnoreCase(String name, String code);
    List<Transporter> findByNameContainingIgnoreCaseOrCodeContainingIgnoreCaseOrPhoneContainingIgnoreCase(String name, String code, String phone);
}