package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.Address;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AddressRepository extends JpaRepository<Address, Long> {

    Optional<Address> findByFullAddress(String fullAddress);

    @Query("SELECT a FROM Address a WHERE " +
           "(:query IS NULL OR :query = '' OR LOWER(a.searchText) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(a.fullAddress) LIKE LOWER(CONCAT('%', :query, '%'))) AND " +
           "(:provinceCode IS NULL OR a.provinceCode = :provinceCode) AND " +
           "(:wardCode IS NULL OR a.wardCode = :wardCode) " +
           "ORDER BY a.updatedAt DESC")
    List<Address> suggestAddresses(@Param("query") String query,
                                   @Param("provinceCode") Long provinceCode,
                                   @Param("wardCode") Long wardCode,
                                   Pageable pageable);
}
