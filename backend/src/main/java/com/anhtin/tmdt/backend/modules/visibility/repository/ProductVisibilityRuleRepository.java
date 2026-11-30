package com.anhtin.tmdt.backend.modules.visibility.repository;

import com.anhtin.tmdt.backend.modules.visibility.entity.ProductVisibilityRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ProductVisibilityRuleRepository extends JpaRepository<ProductVisibilityRule, Long> {

    @Query("""
        SELECT r FROM ProductVisibilityRule r
        WHERE r.active = true
          AND (r.startDate IS NULL OR r.startDate <= :now)
          AND (r.endDate IS NULL OR r.endDate >= :now)
        ORDER BY r.updatedAt DESC, r.id DESC
    """)
    List<ProductVisibilityRule> findEffectiveRules(@Param("now") LocalDateTime now);

    List<ProductVisibilityRule> findAllByOrderByUpdatedAtDescIdDesc();
}

