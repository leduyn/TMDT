package com.anhtin.tmdt.backend.modules.banner.service;

import com.anhtin.tmdt.backend.modules.menu.entity.Menu;
import com.anhtin.tmdt.backend.modules.menu.entity.MenuItem;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuItemType;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuItemRepository;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Tự động bổ sung mục "Quản lý Banner" (/admin/banners) vào menu PRIMARY_SIDEBAR hiện có
 * nếu hệ thống chưa từng có liên kết này.
 */
@Service
public class BannerMenuSeeder implements CommandLineRunner {

    private static final String BANNER_URL = "/admin/banners";

    @Autowired
    private MenuRepository menuRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Override
    @Transactional
    public void run(String... args) {
        if (menuItemRepository.existsByUrl(BANNER_URL)) {
            return;
        }

        List<Menu> menus = menuRepository.findAll();
        for (Menu menu : menus) {
            if (menu.getLocation() != MenuLocation.PRIMARY_SIDEBAR) {
                continue;
            }
            List<MenuItem> roots = menuItemRepository.findByMenuIdAndParentIsNullOrderBySortOrderAsc(menu.getId());
            if (roots.isEmpty() || menuItemRepository.existsByMenuIdAndUrl(menu.getId(), BANNER_URL)) {
                continue;
            }

            MenuItem targetParent = roots.stream()
                    .filter(r -> "/settings".equals(r.getUrl())
                            || (r.getLabel() != null && r.getLabel().toLowerCase().contains("quản trị")))
                    .findFirst()
                    .orElse(roots.get(roots.size() - 1));

            int nextOrder = targetParent.getChildren() != null ? targetParent.getChildren().size() : 0;

            MenuItem bannerItem = new MenuItem();
            bannerItem.setMenu(menu);
            bannerItem.setParent(targetParent);
            bannerItem.setLabel("Quản lý Banner");
            bannerItem.setIcon("Megaphone");
            bannerItem.setType(MenuItemType.SYSTEM_PAGE);
            bannerItem.setUrl(BANNER_URL);
            bannerItem.setTarget("_self");
            bannerItem.setRequiredRoles("ROLE_COMPANY,ROLE_ADMIN");
            bannerItem.setSortOrder(nextOrder);
            bannerItem.setDepth(targetParent.getDepth() != null ? targetParent.getDepth() + 1 : 1);
            bannerItem.setIsActive(true);

            menuItemRepository.save(bannerItem);
        }
    }
}

