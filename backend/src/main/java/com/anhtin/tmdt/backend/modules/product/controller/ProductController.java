package com.anhtin.tmdt.backend.modules.product.controller;

import com.anhtin.tmdt.backend.modules.product.dto.JsonImportRequest;
import com.anhtin.tmdt.backend.modules.product.dto.ProductRequest;
import com.anhtin.tmdt.backend.modules.product.dto.ProductImportRequest;
import com.anhtin.tmdt.backend.modules.product.dto.ProductImportResult;
import com.anhtin.tmdt.backend.modules.common.dto.ProductDTO;
import com.anhtin.tmdt.backend.modules.product.service.ProductService;
import com.anhtin.tmdt.backend.modules.product.service.ProductImportService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.InputStreamResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.util.Base64;
import java.util.List;

import com.anhtin.tmdt.backend.security.services.AgencyAccessUtils;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/products")
@SuppressWarnings("null")
public class ProductController {

    @Autowired
    private ProductService productService;

    @Autowired
    private ProductImportService productImportService;

    @Autowired
    private com.anhtin.tmdt.backend.modules.product.service.FavoriteService favoriteService;

    @GetMapping
    public ResponseEntity<List<ProductDTO>> getAllProducts(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long categoryId,
            Authentication authentication) {
        List<ProductDTO> result;
        if (categoryId != null) {
            result = productService.getProductsByCategory(categoryId, agencyId, customerId, authentication);
        } else {
            result = productService.getAllProducts(agencyId, customerId, authentication);
        }
        if (!AgencyAccessUtils.canViewPrices(authentication)) {
            AgencyAccessUtils.maskProductPrices(result);
        }
        favoriteService.markFavorites(result, authentication);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/page")
    public ResponseEntity<Page<ProductDTO>> getPagedProducts(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) String sortBy,
            Pageable pageable,
            Authentication authentication) {
        Page<ProductDTO> result = productService.getPagedProducts(agencyId, customerId, search, categoryId, brandId, sortBy, pageable, authentication);
        if (!AgencyAccessUtils.canViewPrices(authentication)) {
            AgencyAccessUtils.maskProductPrices(result.getContent());
        }
        favoriteService.markFavorites(result.getContent(), authentication);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductDTO> getProductById(
            @PathVariable @NonNull Long id,
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(defaultValue = "1") Integer quantity,
            Authentication authentication) {
        ProductDTO result = productService.getProductById(id, agencyId, customerId, quantity, authentication);
        if (!AgencyAccessUtils.canViewPrices(authentication)) {
            AgencyAccessUtils.maskProductPrices(result);
        }
        favoriteService.markFavorite(result, authentication);
        return ResponseEntity.ok(result);
    }
    
    // Yêu cầu quyền admin/company/agency để thêm sản phẩm
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    @PostMapping
    public ResponseEntity<ProductDTO> addProduct(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.addProduct(request));
    }
    
    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    @PutMapping("/{id}")
    public ResponseEntity<ProductDTO> updateProduct(@PathVariable @NonNull Long id, @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }
    
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    @PatchMapping("/{id}/commission-eligible")
    public ResponseEntity<ProductDTO> updateCommissionEligible(
            @PathVariable @NonNull Long id,
            @RequestBody java.util.Map<String, Boolean> body) {
        boolean eligible = body == null || !Boolean.FALSE.equals(body.get("commissionEligible"));
        return ResponseEntity.ok(productService.updateCommissionEligible(id, eligible));
    }

    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduct(@PathVariable @NonNull Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok("Product deleted successfully");
    }

    @GetMapping("/import")
    public ResponseEntity<?> importProductsGet() {
        return ResponseEntity.status(org.springframework.http.HttpStatus.METHOD_NOT_ALLOWED)
                .body(java.util.Map.of("message", "Vui lòng sử dụng phương thức POST để import sản phẩm"));
    }

    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    @PostMapping("/import")
    public ResponseEntity<ProductImportResult> importProducts(
            @RequestParam("file") MultipartFile file,
            @RequestParam("mapping") String mappingJson) {
        try {
            ObjectMapper mapper = new ObjectMapper();
            ProductImportRequest request = mapper.readValue(mappingJson, ProductImportRequest.class);
            ProductImportResult result = productImportService.importProducts(file, request);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            throw new RuntimeException("Error parsing import config: " + e.getMessage(), e);
        }
    }

    @GetMapping("/import-json")
    public ResponseEntity<?> importProductsJsonGet(HttpServletRequest request) {
        System.err.println(">>> GET /import-json called from " + request.getRemoteAddr() + " method=" + request.getMethod());
        return ResponseEntity.status(org.springframework.http.HttpStatus.METHOD_NOT_ALLOWED)
                .body(java.util.Map.of("message", "Vui lòng sử dụng phương thức POST để import sản phẩm"));
    }

    @PreAuthorize("hasRole('COMPANY') or hasRole('AGENCY')")
    @PostMapping("/import-json")
    public ResponseEntity<ProductImportResult> importProductsJson(@RequestBody JsonImportRequest request) {
        try {
            byte[] fileBytes = Base64.getDecoder().decode(request.getFileContent());
            ProductImportResult result = productImportService.importProducts(fileBytes, request.getMapping());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            throw new RuntimeException("Error importing products: " + e.getMessage(), e);
        }
    }

    @GetMapping("/import/template")
    public ResponseEntity<InputStreamResource> downloadTemplate() {
        ByteArrayInputStream in = productImportService.exportTemplate();
        HttpHeaders headers = new HttpHeaders();
        headers.add("Content-Disposition", "attachment; filename=product_import_template.xlsx");
        return ResponseEntity.ok()
                .headers(headers)
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(new InputStreamResource(in));
    }
}
