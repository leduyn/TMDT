package com.anhtin.tmdt.backend.modules.menu.repository;

import com.anhtin.tmdt.backend.modules.menu.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByMenuIdAndParentIsNullOrderBySortOrderAsc(Long menuId);
    boolean existsByUrl(String url);
    boolean existsByMenuIdAndUrl(Long menuId, String url);

    @Modifying
    @Query("DELETE FROM MenuItem m WHERE m.menu.id = :menuId")
    void deleteByMenuId(@Param("menuId") Long menuId);
}

