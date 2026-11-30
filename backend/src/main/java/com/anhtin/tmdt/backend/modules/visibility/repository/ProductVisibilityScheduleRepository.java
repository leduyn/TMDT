package com.anhtin.tmdt.backend.modules.visibility.repository;

import com.anhtin.tmdt.backend.modules.visibility.entity.ProductVisibilitySchedule;
import com.anhtin.tmdt.backend.modules.visibility.entity.VisibilityScheduleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ProductVisibilityScheduleRepository extends JpaRepository<ProductVisibilitySchedule, Long> {
    List<ProductVisibilitySchedule> findAllByOrderByScheduledAtDescIdDesc();
    List<ProductVisibilitySchedule> findByStatusAndScheduledAtLessThanEqualOrderByScheduledAtAscIdAsc(
            VisibilityScheduleStatus status, LocalDateTime now);
    boolean existsByCode(String code);
}

