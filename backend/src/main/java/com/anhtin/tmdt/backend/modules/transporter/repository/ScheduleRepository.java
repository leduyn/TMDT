package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.Schedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ScheduleRepository extends JpaRepository<Schedule, Long> {

    List<Schedule> findByRouteIdAndDaysOfWeek(Long routeId, Integer daysOfWeek);

    List<Schedule> findByRouteIdAndActiveTrue(Long routeId);
}