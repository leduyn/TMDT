package com.anhtin.tmdt.backend.modules.credit.repository;

import com.anhtin.tmdt.backend.modules.credit.entity.CreditSettingStatus;
import com.anhtin.tmdt.backend.modules.credit.entity.CustomerCreditSetting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerCreditSettingRepository extends JpaRepository<CustomerCreditSetting, Long> {

    List<CustomerCreditSetting> findByAgencyId(Long agencyId);

    List<CustomerCreditSetting> findByStatus(CreditSettingStatus status);

    Optional<CustomerCreditSetting> findFirstByAgencyIdAndStatusOrderByEffectiveFromDesc(Long agencyId, CreditSettingStatus status);

    @Query("SELECT s FROM CustomerCreditSetting s WHERE s.agency.id = :agencyId AND s.status = :status AND s.effectiveFrom = :effectiveFrom")
    List<CustomerCreditSetting> findDuplicateEffectiveDate(
            @Param("agencyId") Long agencyId,
            @Param("status") CreditSettingStatus status,
            @Param("effectiveFrom") LocalDateTime effectiveFrom
    );

    @Query("SELECT s FROM CustomerCreditSetting s WHERE s.status = 'PENDING_EFFECTIVE' AND s.effectiveFrom <= :now")
    List<CustomerCreditSetting> findPendingSettingsToActivate(@Param("now") LocalDateTime now);
}

