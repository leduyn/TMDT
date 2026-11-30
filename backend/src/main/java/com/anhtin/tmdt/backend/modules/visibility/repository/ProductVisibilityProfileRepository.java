package com.anhtin.tmdt.backend.modules.visibility.repository;

import com.anhtin.tmdt.backend.modules.visibility.entity.ProductVisibilityProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductVisibilityProfileRepository extends JpaRepository<ProductVisibilityProfile, Long> {
    List<ProductVisibilityProfile> findByActiveTrue();
    List<ProductVisibilityProfile> findAllByOrderByUpdatedAtDescIdDesc();
}

