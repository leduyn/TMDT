package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.dto.DebtTransactionDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.DebtTransactionRequest;
import com.anhtin.tmdt.backend.modules.credit.dto.MobilePaymentReportRequest;
import com.anhtin.tmdt.backend.modules.credit.service.DebtTransactionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit/transactions")
public class DebtTransactionController {

    @Autowired
    private DebtTransactionService transactionService;

    @GetMapping
    public ResponseEntity<List<DebtTransactionDTO>> getAllTransactions(
            @RequestParam(required = false) Long agencyId
    ) {
        if (agencyId != null) {
            return ResponseEntity.ok(transactionService.getTransactionsByAgency(agencyId));
        }
        return ResponseEntity.ok(transactionService.getAllTransactions());
    }

    @PostMapping("/payment")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<DebtTransactionDTO> createPayment(
            @RequestBody DebtTransactionRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(transactionService.createPaymentTransaction(req, username));
    }

    @PostMapping("/mobile-payment")
    @PreAuthorize("hasAnyRole('AGENCY', 'CUSTOMER', 'USER', 'ADMIN', 'COMPANY')")
    public ResponseEntity<DebtTransactionDTO> submitMobilePayment(
            @RequestBody MobilePaymentReportRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "MOBILE_USER";
        return ResponseEntity.ok(transactionService.reportMobilePayment(req, username));
    }

    @PostMapping("/adjustment")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<DebtTransactionDTO> createAdjustment(
            @RequestBody DebtTransactionRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(transactionService.createAdjustmentTransaction(req, username));
    }

    @PostMapping("/surcharge")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<DebtTransactionDTO> createSurcharge(
            @RequestBody DebtTransactionRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(transactionService.createSurchargeTransaction(req, username));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<DebtTransactionDTO> approveTransaction(
            @PathVariable Long id,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(transactionService.approveTransaction(id, username));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<DebtTransactionDTO> rejectTransaction(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication auth
    ) {
        String reason = body.get("reason");
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(transactionService.rejectTransaction(id, reason, username));
    }
}

