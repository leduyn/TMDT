package com.anhtin.tmdt.backend.modules.menu.service;

import com.anhtin.tmdt.backend.modules.menu.dto.MenuDTO;
import com.anhtin.tmdt.backend.modules.menu.dto.MenuItemDTO;
import com.anhtin.tmdt.backend.modules.menu.entity.Menu;
import com.anhtin.tmdt.backend.modules.menu.entity.MenuItem;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuItemType;
import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuItemRepository;
import com.anhtin.tmdt.backend.modules.menu.repository.MenuRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class MenuService {

    @Autowired
    private MenuRepository menuRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Transactional
    public List<MenuDTO> getAllMenus() {
        sanitizeActiveMenusPerLocation();
        return menuRepository.findAll().stream()
                .map(this::convertToDTOWithoutItems)
                .collect(Collectors.toList());
    }

    @Transactional
    public Optional<MenuDTO> getMenuById(Long id) {
        Optional<Menu> menuOpt = menuRepository.findById(id);
        if (menuOpt.isPresent()) {
            Menu menu = menuOpt.get();
            if ((menu.getItems() == null || menu.getItems().isEmpty()) && menu.getLocation() == MenuLocation.PRIMARY_SIDEBAR) {
                seedDefaultMenuTree(id);
                menuOpt = menuRepository.findById(id);
            }
        }
        return menuOpt.map(this::convertToDTOWithTree);
    }

    @Transactional
    public MenuDTO createMenu(MenuDTO dto) {
        Menu menu = new Menu();
        menu.setName(dto.getName());
        menu.setLocation(dto.getLocation() != null ? dto.getLocation() : MenuLocation.PRIMARY_SIDEBAR);
        menu.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);
        
        Menu saved = menuRepository.save(menu);
        if (Boolean.TRUE.equals(saved.getIsActive())) {
            deactivateOtherMenusInLocation(saved.getLocation(), saved.getId());
        }

        // Auto seed default structure for new primary sidebar menu
        if (saved.getLocation() == MenuLocation.PRIMARY_SIDEBAR) {
            seedDefaultMenuTree(saved.getId());
            saved = menuRepository.findById(saved.getId()).orElse(saved);
        }

        return convertToDTOWithTree(saved);
    }

    @Transactional
    public MenuDTO updateMenu(Long id, MenuDTO dto) {
        Menu menu = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu không tồn tại với ID: " + id));
        if (dto.getName() != null) menu.setName(dto.getName());
        if (dto.getLocation() != null) menu.setLocation(dto.getLocation());
        if (dto.getIsActive() != null) {
            menu.setIsActive(dto.getIsActive());
            if (Boolean.TRUE.equals(dto.getIsActive())) {
                deactivateOtherMenusInLocation(menu.getLocation(), id);
            }
        }
        Menu saved = menuRepository.save(menu);
        return convertToDTOWithTree(saved);
    }

    @Transactional
    public MenuDTO activateMenu(Long id) {
        Menu menu = menuRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Menu không tồn tại với ID: " + id));
        menu.setIsActive(true);
        deactivateOtherMenusInLocation(menu.getLocation(), id);
        Menu saved = menuRepository.save(menu);
        return convertToDTOWithTree(saved);
    }

    private void deactivateOtherMenusInLocation(MenuLocation location, Long activeMenuId) {
        List<Menu> menus = menuRepository.findAll();
        for (Menu m : menus) {
            if (m.getLocation() == location && !m.getId().equals(activeMenuId)) {
                m.setIsActive(false);
                menuRepository.save(m);
            }
        }
    }

    private void sanitizeActiveMenusPerLocation() {
        List<Menu> menus = menuRepository.findAll();
        Map<MenuLocation, List<Menu>> activeByLocation = menus.stream()
                .filter(m -> Boolean.TRUE.equals(m.getIsActive()))
                .collect(Collectors.groupingBy(Menu::getLocation));
        
        for (Map.Entry<MenuLocation, List<Menu>> entry : activeByLocation.entrySet()) {
            List<Menu> activeList = entry.getValue();
            if (activeList.size() > 1) {
                // Keep the most recently updated active menu, deactivate others
                activeList.sort((a, b) -> {
                    if (a.getUpdatedAt() == null) return 1;
                    if (b.getUpdatedAt() == null) return -1;
                    return b.getUpdatedAt().compareTo(a.getUpdatedAt());
                });
                for (int i = 1; i < activeList.size(); i++) {
                    Menu toDeactivate = activeList.get(i);
                    toDeactivate.setIsActive(false);
                    menuRepository.save(toDeactivate);
                }
            }
        }
    }

    @Transactional
    public void deleteMenu(Long id) {
        menuRepository.deleteById(id);
    }

    @Transactional
    public MenuDTO saveMenuTree(Long menuId, List<MenuItemDTO> rootItemDTOs) {
        Menu menu = menuRepository.findById(menuId)
                .orElseThrow(() -> new RuntimeException("Menu không tồn tại với ID: " + menuId));

        // Clear existing items
        menuItemRepository.deleteByMenuId(menuId);
        menu.getItems().clear();
        menuRepository.saveAndFlush(menu);

        // Re-create items recursively
        if (rootItemDTOs != null) {
            int order = 0;
            for (MenuItemDTO rootDto : rootItemDTOs) {
                saveMenuItemRecursively(menu, null, rootDto, order++, 0);
            }
        }

        Menu updated = menuRepository.findById(menuId).orElse(menu);
        return convertToDTOWithTree(updated);
    }

    @Transactional
    public MenuDTO seedDefaultMenuTree(Long menuId) {
        Menu menu = menuRepository.findById(menuId)
                .orElseThrow(() -> new RuntimeException("Menu không tồn tại với ID: " + menuId));

        menuItemRepository.deleteByMenuId(menuId);
        menu.getItems().clear();
        menuRepository.saveAndFlush(menu);

        List<MenuItemDTO> defaultTree = createDefaultTreeStructure();
        int order = 0;
        for (MenuItemDTO rootDto : defaultTree) {
            saveMenuItemRecursively(menu, null, rootDto, order++, 0);
        }

        Menu updated = menuRepository.findById(menuId).orElse(menu);
        return convertToDTOWithTree(updated);
    }

    private List<MenuItemDTO> createDefaultTreeStructure() {
        List<MenuItemDTO> roots = new ArrayList<>();

        // Group 1: Tổng quan
        roots.add(createGroup("Tổng quan", "LayoutDashboard", "/dashboard", Arrays.asList(
                createSubItem("Trang chủ", "Home", "/"),
                createSubItem("Tổng quan", "LayoutDashboard", "/dashboard"),
                createSubItem("Tích điểm & Vinh danh", "Trophy", "/dashboard/loyalty")
        )));

        // Group 2: Sản phẩm & Danh mục
        roots.add(createGroup("Sản phẩm & Danh mục", "ShoppingBag", "/products", Arrays.asList(
                createSubItem("Sản phẩm", "ShoppingBag", "/products"),
                createSubItem("Danh mục", "Layers", "/categories"),
                createSubItem("Loại SP", "Layers", "/product-types")
        )));

        // Group 3: Giá & Chính sách
        roots.add(createGroup("Giá & Chính sách", "ClipboardList", "/price-lists", Arrays.asList(
                createSubItem("Bảng giá", "ClipboardList", "/price-lists", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Override giá", "Timer", "/price-override-vouchers", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Hẹn giờ giá", "Clock", "/price-vouchers", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Chính sách BH", "ShieldCheck", "/sales-policies", "ROLE_COMPANY", "ROLE_ADMIN")
        )));

        // Group 4: Đơn hàng & Tài chính
        roots.add(createGroup("Đơn hàng & Tài chính", "CreditCard", "/orders", Arrays.asList(
                createSubItem("Đơn hàng", "FileText", "/orders"),
                createSubItem("Tín dụng", "CreditCard", "/credit", "ROLE_COMPANY", "ROLE_AGENCY"),
                createSubItem("Công nợ", "ClipboardList", "/credit/debts", "ROLE_COMPANY", "ROLE_AGENCY", "ROLE_ACCOUNTANT")
        )));

        // Group 5: Khách hàng & Đối tác
        roots.add(createGroup("Khách hàng & Đối tác", "Building2", "/agencies", Arrays.asList(
                createSubItem("Khách hàng", "Building2", "/agencies", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Người mua", "Users", "/customers", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Yêu cầu nâng cấp", "ArrowUpDown", "/admin/customer-upgrade", "ROLE_COMPANY", "ROLE_ADMIN")
        )));

        // Group 6: Khảo sát & Báo cáo
        roots.add(createGroup("Khảo sát & Báo cáo", "HelpCircle", "/survey/questions", Arrays.asList(
                createSubItem("Khảo sát", "HelpCircle", "/survey/questions", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("TK Khảo sát", "BarChart", "/survey/reports", "ROLE_COMPANY", "ROLE_ADMIN")
        )));

        // Group 7: Quản trị & Cài đặt
        roots.add(createGroup("Quản trị & Cài đặt", "Settings", "/settings", Arrays.asList(
                createSubItem("Quản lý Menu", "MenuIcon", "/admin/menus", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Người dùng", "User", "/users", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Khu vực KD", "MapPin", "/regions", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Hướng dẫn", "BookOpen", "/admin/guides", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Quản lý Banner", "Megaphone", "/admin/banners", "ROLE_COMPANY", "ROLE_ADMIN"),
                createSubItem("Cài đặt", "Settings", "/settings", "ROLE_COMPANY")
        )));

        return roots;
    }

    private MenuItemDTO createGroup(String label, String icon, String url, List<MenuItemDTO> children) {
        MenuItemDTO dto = new MenuItemDTO();
        dto.setLabel(label);
        dto.setIcon(icon);
        dto.setType(MenuItemType.SYSTEM_PAGE);
        dto.setUrl(url);
        dto.setTarget("_self");
        dto.setRequiredRoles(Arrays.asList("ROLE_USER"));
        dto.setIsActive(true);
        dto.setChildren(children);
        return dto;
    }

    private MenuItemDTO createSubItem(String label, String icon, String url, String... roles) {
        MenuItemDTO dto = new MenuItemDTO();
        dto.setLabel(label);
        dto.setIcon(icon);
        dto.setType(MenuItemType.SYSTEM_PAGE);
        dto.setUrl(url);
        dto.setTarget("_self");
        if (roles != null && roles.length > 0) {
            dto.setRequiredRoles(Arrays.asList(roles));
        } else {
            dto.setRequiredRoles(Arrays.asList("ROLE_USER"));
        }
        dto.setIsActive(true);
        return dto;
    }

    private void saveMenuItemRecursively(Menu menu, MenuItem parent, MenuItemDTO dto, int order, int depth) {
        MenuItem item = new MenuItem();
        item.setMenu(menu);
        item.setParent(parent);
        item.setLabel(dto.getLabel());
        item.setIcon(dto.getIcon());
        item.setType(dto.getType() != null ? dto.getType() : MenuItemType.CUSTOM_LINK);
        item.setUrl(dto.getUrl());
        item.setTarget(dto.getTarget() != null ? dto.getTarget() : "_self");
        
        if (dto.getRequiredRoles() != null && !dto.getRequiredRoles().isEmpty()) {
            item.setRequiredRoles(String.join(",", dto.getRequiredRoles()));
        } else {
            item.setRequiredRoles(null);
        }

        item.setSortOrder(order);
        item.setDepth(depth);
        item.setIsActive(dto.getIsActive() != null ? dto.getIsActive() : true);

        MenuItem saved = menuItemRepository.save(item);

        if (dto.getChildren() != null && !dto.getChildren().isEmpty()) {
            int childOrder = 0;
            for (MenuItemDTO childDto : dto.getChildren()) {
                saveMenuItemRecursively(menu, saved, childDto, childOrder++, depth + 1);
            }
        }
    }

    public Optional<MenuDTO> getPublicMenuByLocation(MenuLocation location, List<String> userRoles) {
        return menuRepository.findFirstByLocationAndIsActiveTrueOrderByUpdatedAtDesc(location)
                .map(menu -> {
                    MenuDTO dto = convertToDTOWithoutItems(menu);
                    List<MenuItem> rootItems = menuItemRepository.findByMenuIdAndParentIsNullOrderBySortOrderAsc(menu.getId());
                    List<MenuItemDTO> filteredRootItems = rootItems.stream()
                            .map(item -> convertMenuItemToDTOWithRoleFilter(item, userRoles))
                            .filter(Objects::nonNull)
                            .collect(Collectors.toList());
                    dto.setItems(filteredRootItems);
                    return dto;
                });
    }

    private MenuItemDTO convertMenuItemToDTOWithRoleFilter(MenuItem item, List<String> userRoles) {
        if (Boolean.FALSE.equals(item.getIsActive())) {
            return null;
        }

        // Filter by role if specified
        if (item.getRequiredRoles() != null && !item.getRequiredRoles().trim().isEmpty()) {
            List<String> required = Arrays.asList(item.getRequiredRoles().split(","));
            boolean hasPermission = required.contains("ROLE_USER") || 
                    (userRoles != null && userRoles.stream().anyMatch(required::contains));
            if (!hasPermission) {
                return null;
            }
        }

        MenuItemDTO dto = new MenuItemDTO();
        dto.setId(item.getId());
        dto.setMenuId(item.getMenu().getId());
        dto.setParentId(item.getParent() != null ? item.getParent().getId() : null);
        dto.setLabel(item.getLabel());
        dto.setIcon(item.getIcon());
        dto.setType(item.getType());
        dto.setUrl(item.getUrl());
        dto.setTarget(item.getTarget());
        
        if (item.getRequiredRoles() != null && !item.getRequiredRoles().trim().isEmpty()) {
            dto.setRequiredRoles(Arrays.asList(item.getRequiredRoles().split(",")));
        } else {
            dto.setRequiredRoles(new ArrayList<>());
        }

        dto.setSortOrder(item.getSortOrder());
        dto.setDepth(item.getDepth());
        dto.setIsActive(item.getIsActive());

        if (item.getChildren() != null && !item.getChildren().isEmpty()) {
            List<MenuItemDTO> childDTOs = item.getChildren().stream()
                    .map(child -> convertMenuItemToDTOWithRoleFilter(child, userRoles))
                    .filter(Objects::nonNull)
                    .sorted(Comparator.comparingInt(c -> (c.getSortOrder() != null ? c.getSortOrder() : 0)))
                    .collect(Collectors.toList());
            dto.setChildren(childDTOs);
        }

        return dto;
    }

    private MenuDTO convertToDTOWithoutItems(Menu menu) {
        MenuDTO dto = new MenuDTO();
        dto.setId(menu.getId());
        dto.setName(menu.getName());
        dto.setLocation(menu.getLocation());
        dto.setIsActive(menu.getIsActive());
        dto.setItemCount(menu.getItems() != null ? menu.getItems().size() : 0);
        dto.setCreatedAt(menu.getCreatedAt());
        dto.setUpdatedAt(menu.getUpdatedAt());
        return dto;
    }

    private MenuDTO convertToDTOWithTree(Menu menu) {
        MenuDTO dto = convertToDTOWithoutItems(menu);
        List<MenuItem> rootItems = menuItemRepository.findByMenuIdAndParentIsNullOrderBySortOrderAsc(menu.getId());
        List<MenuItemDTO> rootDTOs = rootItems.stream()
                .map(this::convertMenuItemToDTOFull)
                .collect(Collectors.toList());
        dto.setItems(rootDTOs);
        return dto;
    }

    private MenuItemDTO convertMenuItemToDTOFull(MenuItem item) {
        MenuItemDTO dto = new MenuItemDTO();
        dto.setId(item.getId());
        dto.setMenuId(item.getMenu().getId());
        dto.setParentId(item.getParent() != null ? item.getParent().getId() : null);
        dto.setLabel(item.getLabel());
        dto.setIcon(item.getIcon());
        dto.setType(item.getType());
        dto.setUrl(item.getUrl());
        dto.setTarget(item.getTarget());
        
        if (item.getRequiredRoles() != null && !item.getRequiredRoles().trim().isEmpty()) {
            dto.setRequiredRoles(Arrays.asList(item.getRequiredRoles().split(",")));
        } else {
            dto.setRequiredRoles(new ArrayList<>());
        }

        dto.setSortOrder(item.getSortOrder());
        dto.setDepth(item.getDepth());
        dto.setIsActive(item.getIsActive());

        if (item.getChildren() != null && !item.getChildren().isEmpty()) {
            List<MenuItemDTO> childDTOs = item.getChildren().stream()
                    .sorted(Comparator.comparingInt(MenuItem::getSortOrder))
                    .map(this::convertMenuItemToDTOFull)
                    .collect(Collectors.toList());
            dto.setChildren(childDTOs);
        }

        return dto;
    }
}

