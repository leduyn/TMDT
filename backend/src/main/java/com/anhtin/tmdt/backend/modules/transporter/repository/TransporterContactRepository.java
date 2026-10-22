package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.TransporterContact;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransporterContactRepository extends JpaRepository<TransporterContact, Long> {
    List<TransporterContact> findByTransporterId(Long transporterId);
}