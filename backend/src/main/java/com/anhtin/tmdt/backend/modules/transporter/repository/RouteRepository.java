package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.Route;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RouteRepository extends JpaRepository<Route, Long> {

    List<Route> findByTransporterId(Long transporterId);

    @Query("SELECT r FROM Route r WHERE r.active = true AND " +
           "r.transporter.status = com.anhtin.tmdt.backend.modules.transporter.entity.TransporterStatus.ACTIVE AND " +
           "(:originProvinceCode IS NULL OR r.originProvinceCode = :originProvinceCode) AND " +
           "(:originWardCode IS NULL OR r.originWardCode IS NULL OR r.originWardCode = :originWardCode) AND " +
           "(:destProvinceCode IS NULL OR r.destProvinceCode = :destProvinceCode) AND " +
           "(:destWardCode IS NULL OR r.destWardCode IS NULL OR r.destWardCode = :destWardCode)")
    List<Route> searchRoutes(@Param("originProvinceCode") Long originProvinceCode,
                             @Param("originWardCode") Long originWardCode,
                             @Param("destProvinceCode") Long destProvinceCode,
                             @Param("destWardCode") Long destWardCode);
}
