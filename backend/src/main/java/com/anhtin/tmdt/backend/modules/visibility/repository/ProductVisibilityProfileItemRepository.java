package com.anhtin.tmdt.backend.modules.visibility.repository;

import com.anhtin.tmdt.backend.modules.visibility.entity.ProductVisibilityProfileItem;
import com.anhtin.tmdt.backend.modules.visibility.entity.VisibilityTargetType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ProductVisibilityProfileItemRepository extends JpaRepository<ProductVisibilityProfileItem, Long> {
    Optional<ProductVisibilityProfileItem> findByProfileIdAndTargetTypeAndTargetId(
            Long profileId, VisibilityTargetType targetType, Long targetId);
}

