package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.TransporterRoute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransporterRouteRepository extends JpaRepository<TransporterRoute, Long> {
    List<TransporterRoute> findByTransporterId(Long transporterId);

    @Query("SELECT r FROM TransporterRoute r WHERE r.active = true AND " +
           "r.transporter.status = com.anhtin.tmdt.backend.modules.transporter.entity.TransporterStatus.ACTIVE AND " +
           "(:originProvinceCode IS NULL OR r.originProvinceCode = :originProvinceCode) AND " +
           "(:originWardCode IS NULL OR r.originWardCode IS NULL OR r.originWardCode = :originWardCode) AND " +
           "(:destProvinceCode IS NULL OR r.destProvinceCode = :destProvinceCode) AND " +
           "(:destWardCode IS NULL OR r.destWardCode IS NULL OR r.destWardCode = :destWardCode)")
    List<TransporterRoute> searchRoutes(@Param("originProvinceCode") Long originProvinceCode,
                                        @Param("originWardCode") Long originWardCode,
                                        @Param("destProvinceCode") Long destProvinceCode,
                                        @Param("destWardCode") Long destWardCode);

    @Query("SELECT r FROM TransporterRoute r WHERE r.active = true AND r.transporter.id IN :transporterIds " +
           "AND (:destProvinceCode IS NULL OR r.destProvinceCode = :destProvinceCode) AND " +
           "(:destWardCode IS NULL OR r.destWardCode IS NULL OR r.destWardCode = :destWardCode) AND " +
           "(:originProvinceCode IS NULL OR r.originProvinceCode = :originProvinceCode)")
    List<TransporterRoute> findRoutesForTransporters(@Param("transporterIds") List<Long> transporterIds,
                                                     @Param("destProvinceCode") Long destProvinceCode,
                                                     @Param("destWardCode") Long destWardCode,
                                                     @Param("originProvinceCode") Long originProvinceCode);
}