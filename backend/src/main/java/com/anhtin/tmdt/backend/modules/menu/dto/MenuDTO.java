package com.anhtin.tmdt.backend.modules.menu.dto;

import com.anhtin.tmdt.backend.modules.menu.enums.MenuLocation;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
public class MenuDTO {
    private Long id;
    private String name;
    private MenuLocation location;
    private Boolean isActive;
    private Integer itemCount = 0;
    private List<MenuItemDTO> items = new ArrayList<>();
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
