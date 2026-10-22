package com.anhtin.tmdt.backend.modules.transporter.repository;

import com.anhtin.tmdt.backend.modules.transporter.entity.Trip;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface TripRepository extends JpaRepository<Trip, Long> {

    List<Trip> findByScheduleId(Long scheduleId);

    @Query(value = "SELECT t FROM Trip t WHERE t.date = ?1 AND t.status = ?2", nativeQuery = false)
    List<Trip> findByDateAndStatus(LocalDate date, String status);

    @Query(value = "SELECT t FROM Trip t WHERE t.schedule.route.transporter.id = ?1 AND t.date = ?2", nativeQuery = false)
    List<Trip> findByTransporterAndDate(Long transporterId, LocalDate date);
}