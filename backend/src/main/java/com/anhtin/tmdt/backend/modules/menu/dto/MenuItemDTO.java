package com.anhtin.tmdt.backend.modules.menu.dto;

import com.anhtin.tmdt.backend.modules.menu.enums.MenuItemType;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class MenuItemDTO {
    private Long id;
    private Long menuId;
    private Long parentId;
    private String label;
    private String icon;
    private MenuItemType type;
    private String url;
    private String target;
    private List<String> requiredRoles = new ArrayList<>();
    private Integer sortOrder;
    private Integer depth;
    private Boolean isActive;
    private List<MenuItemDTO> children = new ArrayList<>();
}
