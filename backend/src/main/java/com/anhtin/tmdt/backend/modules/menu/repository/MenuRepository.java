package com.anhtin.tmdt.backend.modules.menu.repository;

import com.anhtin.tmdt.backend.modules.menu.entity.Menu;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface MenuRepository extends JpaRepository<Menu, Long> {
    Optional<Menu> findFirstByLocationAndIsActiveTrueOrderByUpdatedAtDesc(MenuLocation location);
}
