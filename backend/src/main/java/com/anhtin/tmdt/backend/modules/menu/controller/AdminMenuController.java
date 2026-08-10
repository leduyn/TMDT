package com.anhtin.tmdt.backend.modules.menu.controller;

import com.anhtin.tmdt.backend.modules.menu.dto.MenuDTO;
import com.anhtin.tmdt.backend.modules.menu.dto.SaveMenuTreeRequest;
import com.anhtin.tmdt.backend.modules.menu.service.MenuService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/admin/menus")
@PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
public class AdminMenuController {

    @Autowired
    private MenuService menuService;

    @GetMapping
    public ResponseEntity<List<MenuDTO>> getAllMenus() {
        return ResponseEntity.ok(menuService.getAllMenus());
    }

    @PostMapping
    public ResponseEntity<MenuDTO> createMenu(@RequestBody MenuDTO dto) {
        return ResponseEntity.ok(menuService.createMenu(dto));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MenuDTO> getMenuById(@PathVariable Long id) {
        return menuService.getMenuById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<MenuDTO> updateMenu(@PathVariable Long id, @RequestBody MenuDTO dto) {
        return ResponseEntity.ok(menuService.updateMenu(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMenu(@PathVariable Long id) {
        menuService.deleteMenu(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/tree")
    public ResponseEntity<MenuDTO> saveMenuTree(@PathVariable Long id, @RequestBody SaveMenuTreeRequest request) {
        return ResponseEntity.ok(menuService.saveMenuTree(id, request.getItems()));
    }

    @PostMapping("/{id}/seed-default")
    public ResponseEntity<MenuDTO> seedDefaultMenuTree(@PathVariable Long id) {
        return ResponseEntity.ok(menuService.seedDefaultMenuTree(id));
    }
}
