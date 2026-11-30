package com.anhtin.tmdt.backend.modules.banner.repository;

import com.anhtin.tmdt.backend.modules.banner.entity.BannerUserLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BannerUserLogRepository extends JpaRepository<BannerUserLog, Long> {
    Optional<BannerUserLog> findFirstByBannerIdAndPrincipalTypeAndPrincipalId(Long bannerId, String principalType, Long principalId);
    Optional<BannerUserLog> findFirstByBannerIdAndPrincipalTypeAndDeviceId(Long bannerId, String principalType, String deviceId);

    List<BannerUserLog> findByBannerIdInAndPrincipalTypeAndPrincipalId(List<Long> bannerIds, String principalType, Long principalId);
    List<BannerUserLog> findByBannerIdInAndPrincipalTypeAndDeviceId(List<Long> bannerIds, String principalType, String deviceId);

    @Query("SELECT COALESCE(SUM(l.impressionCount), 0) FROM BannerUserLog l WHERE l.bannerId = :bannerId")
    long sumImpressionsByBannerId(@Param("bannerId") Long bannerId);

    @Query("SELECT COALESCE(SUM(l.clickCount), 0) FROM BannerUserLog l WHERE l.bannerId = :bannerId")
    long sumClicksByBannerId(@Param("bannerId") Long bannerId);

    @Query("SELECT COALESCE(SUM(l.dismissCount), 0) FROM BannerUserLog l WHERE l.bannerId = :bannerId")
    long sumDismissesByBannerId(@Param("bannerId") Long bannerId);

    void deleteByBannerId(Long bannerId);
}

