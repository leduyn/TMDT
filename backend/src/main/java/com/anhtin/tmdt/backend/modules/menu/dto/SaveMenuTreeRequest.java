package com.anhtin.tmdt.backend.modules.menu.dto;

import lombok.Data;

import java.util.List;

@Data
public class SaveMenuTreeRequest {
    private List<MenuItemDTO> items;
}
