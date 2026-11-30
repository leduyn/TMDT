package com.anhtin.tmdt.backend.modules.inventory.controller;

import com.anhtin.tmdt.backend.modules.inventory.dto.InventoryReportDTO;
import com.anhtin.tmdt.backend.modules.inventory.service.InventoryReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

@CrossOrigin(origins = "*", maxAge = 3600)
@RestController
@RequestMapping("/api/inventory")
public class InventoryReportController {

    @Autowired
    private InventoryReportService reportService;

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/stock-report")
    public ResponseEntity<InventoryReportDTO.StockReportPage> getStockReport(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "ALL") String stockAlert,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(reportService.getStockReport(
                warehouseId, fromDate, toDate, categoryId, search, stockAlert, page, size));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/stock-report/export")
    public ResponseEntity<byte[]> exportStockReport(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "ALL") String stockAlert
    ) throws IOException {
        byte[] bytes = reportService.exportStockReportExcel(
                warehouseId, fromDate, toDate, categoryId, search, stockAlert);
        String filename = "bao-cao-ton-kho-" + LocalDate.now() + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + filename)
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY') or hasRole('AGENCY')")
    @GetMapping("/products/{productId}/warehouses")
    public ResponseEntity<List<InventoryReportDTO.ProductWarehouseBalance>> getProductWarehouseBalances(
            @PathVariable Long productId
    ) {
        return ResponseEntity.ok(reportService.getProductWarehouseBalances(productId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/products/{productId}/pending-orders")
    public ResponseEntity<InventoryReportDTO.ProductPendingOrders> getProductPendingOrders(
            @PathVariable Long productId,
            @RequestParam(required = false) Long warehouseId
    ) {
        return ResponseEntity.ok(reportService.getProductPendingOrders(productId, warehouseId));
    }

    @PreAuthorize("hasRole('ADMIN') or hasRole('COMPANY')")
    @GetMapping("/products/{productId}/ledger")
    public ResponseEntity<Page<InventoryReportDTO.LedgerItem>> getProductLedger(
            @PathVariable Long productId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(reportService.getProductLedger(
                productId, warehouseId, PageRequest.of(Math.max(0, page), Math.max(1, Math.min(size, 100)))));
    }
}

