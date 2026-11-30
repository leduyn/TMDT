package com.anhtin.tmdt.backend.modules.inventory.repository;

import com.anhtin.tmdt.backend.modules.inventory.entity.Warehouse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {
    Optional<Warehouse> findByCode(String code);
    boolean existsByCode(String code);
    Optional<Warehouse> findFirstByIsDefaultTrue();
    List<Warehouse> findAllByOrderByIsDefaultDescIdAsc();
    List<Warehouse> findByActiveTrueOrderByIsDefaultDescIdAsc();
}

