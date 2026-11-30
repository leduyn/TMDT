package com.anhtin.tmdt.backend.modules.banner.repository;

import com.anhtin.tmdt.backend.modules.banner.entity.Banner;
import com.anhtin.tmdt.backend.modules.banner.entity.BannerPlacementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BannerRepository extends JpaRepository<Banner, Long> {
    List<Banner> findAllByOrderByPriorityDescCreatedAtDesc();
    List<Banner> findByActiveTrueAndPlacementTypeOrderByPriorityDescIdDesc(BannerPlacementType placementType);
}

