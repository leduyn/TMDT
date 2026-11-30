package com.anhtin.tmdt.backend.modules.loyalty.repository;

import com.anhtin.tmdt.backend.modules.loyalty.entity.CustomerTitle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CustomerTitleRepository extends JpaRepository<CustomerTitle, Long> {

    @Query("SELECT ct FROM CustomerTitle ct WHERE ct.agency.id = :customerId")
    List<CustomerTitle> findByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT COUNT(ct) > 0 FROM CustomerTitle ct WHERE ct.agency.id = :customerId AND ct.titleName = :titleName")
    boolean existsByCustomerIdAndTitleName(@Param("customerId") Long customerId, @Param("titleName") String titleName);
}
