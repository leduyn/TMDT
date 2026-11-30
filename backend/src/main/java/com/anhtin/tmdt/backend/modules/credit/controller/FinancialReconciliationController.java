package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.entity.DebtPaymentAllocation;
import com.anhtin.tmdt.backend.modules.credit.entity.FinancialAuditLedger;
import com.anhtin.tmdt.backend.modules.credit.repository.DebtPaymentAllocationRepository;
import com.anhtin.tmdt.backend.modules.credit.service.FinancialAuditLedgerService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit/reconciliation")
@RequiredArgsConstructor
public class FinancialReconciliationController {

    private final FinancialAuditLedgerService ledgerService;
    private final DebtPaymentAllocationRepository allocationRepository;

    /**
     * KPI tổng quan Đối soát: Doanh thu thuần, Tiền thu thực tế, Cấn trừ phi tiền mặt, Biến động nợ
     */
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return ResponseEntity.ok(ledgerService.getReconciliationSummary(agencyId, customerId, from, to));
    }

    /**
     * Sổ cái nhật ký kiểm toán biến động tài chính (Audit Ledger)
     */
    @GetMapping("/ledger")
    public ResponseEntity<Page<FinancialAuditLedger>> getLedger(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(ledgerService.getLedger(agencyId, customerId, from, to, PageRequest.of(page, size)));
    }

    /**
     * Bảng Đối soát 3 bên: Đơn hàng <-> Công nợ <-> Phân bổ thanh toán
     */
    @GetMapping("/three-way")
    public ResponseEntity<List<Map<String, Object>>> getThreeWayCheck(
            @RequestParam(required = false) Long agencyId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to
    ) {
        return ResponseEntity.ok(ledgerService.getThreeWayCheck(agencyId, from, to));
    }

    /**
     * Lấy danh sách phân bổ thanh toán chi tiết
     */
    @GetMapping("/allocations")
    public ResponseEntity<List<DebtPaymentAllocation>> getAllocations(
            @RequestParam(required = false) Long debtId,
            @RequestParam(required = false) Long transactionId,
            @RequestParam(required = false) Long agencyId
    ) {
        if (debtId != null) {
            return ResponseEntity.ok(allocationRepository.findByDebtId(debtId));
        }
        if (transactionId != null) {
            return ResponseEntity.ok(allocationRepository.findByTransactionId(transactionId));
        }
        if (agencyId != null) {
            return ResponseEntity.ok(allocationRepository.findByAgencyId(agencyId));
        }
        return ResponseEntity.ok(allocationRepository.findAll());
    }

    /**
     * Chạy đồng bộ hồi tố dữ liệu lịch sử vào sổ cái
     */
    @PostMapping("/sync-historical")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<Map<String, Object>> syncHistorical() {
        return ResponseEntity.ok(ledgerService.syncHistoricalData());
    }
}
