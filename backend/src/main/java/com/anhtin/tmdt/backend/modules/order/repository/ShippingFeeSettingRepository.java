package com.anhtin.tmdt.backend.modules.order.repository;

import com.anhtin.tmdt.backend.modules.order.entity.ShippingFeeSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ShippingFeeSettingRepository extends JpaRepository<ShippingFeeSetting, Long> {
    @Query("SELECT s FROM ShippingFeeSetting s ORDER BY s.effectiveDate DESC, s.id DESC LIMIT 1")
    Optional<ShippingFeeSetting> findCurrentSetting();
}

