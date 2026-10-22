package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.order.entity.Order;
import com.anhtin.tmdt.backend.modules.transporter.entity.OrderTransporter;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderTransporterRepository extends JpaRepository<OrderTransporter, Long> {
    Optional<OrderTransporter> findByOrder(Order order);
    Optional<OrderTransporter> findByOrderId(Long orderId);

    @Query("SELECT ot FROM OrderTransporter ot JOIN ot.order o JOIN o.customer c WHERE c.id = :customerId ORDER BY ot.createdAt DESC")
    List<OrderTransporter> findByCustomerId(@Param("customerId") Long customerId);

    @Query("SELECT ot FROM OrderTransporter ot JOIN FETCH ot.order o JOIN o.agency a LEFT JOIN FETCH o.customer WHERE a.id = :agencyId ORDER BY ot.createdAt DESC")
    List<OrderTransporter> findByAgencyId(@Param("agencyId") Long agencyId);
}