package com.anhtin.tmdt.backend.modules.inventory.controller;

import com.anhtin.tmdt.backend.modules.common.dto.MessageResponse;
import com.anhtin.tmdt.backend.modules.inventory.dto.WarehouseDTO;
import com.anhtin.tmdt.backend.modules.inventory.service.WarehouseService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/warehouses")
public class WarehouseController {

    @Autowired
    private WarehouseService warehouseService;

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY') or hasRole('AGENCY')")
    @GetMapping
    public ResponseEntity<List<WarehouseDTO.Item>> listWarehouses(
            @RequestParam(defaultValue = "false") boolean activeOnly
    ) {
        return ResponseEntity.ok(warehouseService.listWarehouses(activeOnly));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PostMapping
    public ResponseEntity<?> createWarehouse(@RequestBody WarehouseDTO.Request request) {
        try {
            return ResponseEntity.ok(warehouseService.createWarehouse(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PutMapping("/{id}")
    public ResponseEntity<?> updateWarehouse(
            @PathVariable Long id,
            @RequestBody WarehouseDTO.Request request
    ) {
        try {
            return ResponseEntity.ok(warehouseService.updateWarehouse(id, request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> toggleStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        try {
            boolean active = Boolean.TRUE.equals(body.get("active"));
            return ResponseEntity.ok(warehouseService.toggleStatus(id, active));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }
}

