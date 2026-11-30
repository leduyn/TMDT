package com.anhtin.tmdt.backend.modules.product.service;

import com.anhtin.tmdt.backend.modules.menu.entity.Menu;
import com.anhtin.tmdt.backend.modules.menu.entity.MenuItem;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuItemType;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuItemRepository;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Ensures PostgreSQL schema compatibility for upgraded product_reviews (nullable customer_id
 * when agency/staff reviews) and seeds the /admin/reviews menu link if absent.
 */
@Service
public class ProductUpgradeInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ProductUpgradeInitializer.class);
    private static final String REVIEWS_URL = "/admin/reviews";

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private MenuRepository menuRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Override
    @Transactional
    public void run(String... args) {
        ensureReviewSchemaCompatibility();
        seedReviewMenu();
    }

    private void ensureReviewSchemaCompatibility() {
        try {
            jdbcTemplate.execute("ALTER TABLE product_reviews ALTER COLUMN customer_id DROP NOT NULL");
            jdbcTemplate.execute(
                "UPDATE product_reviews SET reviewer_type = 'USER', reviewer_id = customer_id " +
                "WHERE reviewer_id IS NULL AND customer_id IS NOT NULL"
            );
            jdbcTemplate.execute(
                "UPDATE products p SET " +
                "  average_rating = COALESCE((SELECT AVG(r.rating) FROM product_reviews r WHERE r.product_id = p.id AND COALESCE(r.status, 'VISIBLE') = 'VISIBLE'), 0), " +
                "  review_count = COALESCE((SELECT COUNT(*) FROM product_reviews r WHERE r.product_id = p.id AND COALESCE(r.status, 'VISIBLE') = 'VISIBLE'), 0), " +
                "  favorite_count = COALESCE((SELECT COUNT(*) FROM product_favorites f WHERE f.product_id = p.id), 0)"
            );
        } catch (Exception e) {
            log.warn("ProductUpgradeInitializer schema sync skipped: {}", e.getMessage());
        }
    }

    private void seedReviewMenu() {
        if (menuItemRepository.existsByUrl(REVIEWS_URL)) {
            return;
        }
        List<Menu> menus = menuRepository.findAll();
        for (Menu menu : menus) {
            if (menu.getLocation() != MenuLocation.PRIMARY_SIDEBAR) {
                continue;
            }
            List<MenuItem> roots = menuItemRepository.findByMenuIdAndParentIsNullOrderBySortOrderAsc(menu.getId());
            if (roots.isEmpty() || menuItemRepository.existsByMenuIdAndUrl(menu.getId(), REVIEWS_URL)) {
                continue;
            }
            MenuItem targetParent = roots.stream()
                    .filter(r -> "/products".equals(r.getUrl())
                            || (r.getLabel() != null && r.getLabel().toLowerCase().contains("sản phẩm")))
                    .findFirst()
                    .orElse(roots.get(roots.size() - 1));

            int nextOrder = targetParent.getChildren() != null ? targetParent.getChildren().size() : 0;

            MenuItem item = new MenuItem();
            item.setMenu(menu);
            item.setParent(targetParent);
            item.setLabel("Đánh giá sản phẩm");
            item.setIcon("Star");
            item.setType(MenuItemType.SYSTEM_PAGE);
            item.setUrl(REVIEWS_URL);
            item.setTarget("_self");
            item.setRequiredRoles("ROLE_COMPANY,ROLE_ADMIN");
            item.setSortOrder(nextOrder);
            item.setDepth(targetParent.getDepth() != null ? targetParent.getDepth() + 1 : 1);
            item.setIsActive(true);
            menuItemRepository.save(item);
        }
    }
}
