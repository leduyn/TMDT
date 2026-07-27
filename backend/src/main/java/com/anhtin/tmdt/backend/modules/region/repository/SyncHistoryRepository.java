package com.anhtin.tmdt.backend.modules.region.repository;

import com.anhtin.tmdt.backend.modules.region.entity.SyncHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface SyncHistoryRepository extends JpaRepository<SyncHistory, Long> {
    List<SyncHistory> findByOrderByStartedAtDesc();
}
