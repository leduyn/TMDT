package com.anhtin.tmdt.backend.modules.customer.repository;

import com.anhtin.tmdt.backend.modules.customer.entity.CustomerAddressMapping;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerAddressMappingRepository extends JpaRepository<CustomerAddressMapping, Long> {
    List<CustomerAddressMapping> findByCustomerIdOrderByIsDefaultDescCreatedAtDesc(Long customerId);
    Optional<CustomerAddressMapping> findByCustomerIdAndAddressId(Long customerId, Long addressId);
}
