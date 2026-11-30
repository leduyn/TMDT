package com.anhtin.tmdt.backend.modules.visibility.controller;

import com.anhtin.tmdt.backend.modules.visibility.dto.ProductVisibilityRuleDTO;
import com.anhtin.tmdt.backend.modules.visibility.dto.ProductVisibilityRuleRequest;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilitySimulationRequest;
import com.anhtin.tmdt.backend.modules.visibility.dto.VisibilitySimulationResponse;
import com.anhtin.tmdt.backend.modules.visibility.service.ProductVisibilityService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/admin/product-visibility-rules")
@PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
public class ProductVisibilityController {

    @Autowired
    private ProductVisibilityService visibilityService;

    @GetMapping
    public ResponseEntity<List<ProductVisibilityRuleDTO>> getAllRules() {
        return ResponseEntity.ok(visibilityService.getAllRules());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductVisibilityRuleDTO> getRuleById(@PathVariable Long id) {
        return ResponseEntity.ok(visibilityService.getRuleById(id));
    }

    @PostMapping
    public ResponseEntity<ProductVisibilityRuleDTO> createRule(
            @Valid @RequestBody ProductVisibilityRuleRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "admin";
        return ResponseEntity.ok(visibilityService.createRule(request, username));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductVisibilityRuleDTO> updateRule(
            @PathVariable Long id,
            @Valid @RequestBody ProductVisibilityRuleRequest request) {
        return ResponseEntity.ok(visibilityService.updateRule(id, request));
    }

    @PatchMapping("/{id}/toggle")
    public ResponseEntity<ProductVisibilityRuleDTO> toggleRule(@PathVariable Long id) {
        return ResponseEntity.ok(visibilityService.toggleRule(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRule(@PathVariable Long id) {
        visibilityService.deleteRule(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/simulate")
    public ResponseEntity<VisibilitySimulationResponse> simulate(@RequestBody VisibilitySimulationRequest request) {
        return ResponseEntity.ok(visibilityService.simulate(request));
    }
}

