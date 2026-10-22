package com.anhtin.tmdt.backend.modules.product.controller;

import com.anhtin.tmdt.backend.modules.product.dto.ProductTierPriceDTO;
import com.anhtin.tmdt.backend.modules.product.service.ProductService;
import com.anhtin.tmdt.backend.modules.product.service.ProductTierPriceService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ProductTierPriceController {

    @Autowired
    private ProductTierPriceService tierPriceService;


    @GetMapping("/{id}/tiers")
    public ResponseEntity<List<ProductTierPriceDTO>> getTierPrices(@PathVariable Long id) {
        return ResponseEntity.ok(tierPriceService.getTierPrices(id));
    }

    @PostMapping("/tiers")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public ResponseEntity<List<ProductTierPriceDTO>> saveTierPrices(
            @RequestParam Long productId,
            @Valid @RequestBody List<ProductTierPriceDTO> tierPrices) {
        return ResponseEntity.ok(tierPriceService.saveTierPrices(productId, tierPrices));
    }

    @DeleteMapping("/tiers/{id}")
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    public ResponseEntity<?> deleteTierPrice(@PathVariable Long id) {
        tierPriceService.deleteTierPrice(id);
        return ResponseEntity.ok("Deleted successfully");
    }
}
