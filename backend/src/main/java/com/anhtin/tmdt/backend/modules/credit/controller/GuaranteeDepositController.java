package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.dto.GuaranteeTransactionDTO;
import com.anhtin.tmdt.backend.modules.credit.dto.GuaranteeTransactionRequest;
import com.anhtin.tmdt.backend.modules.credit.service.GuaranteeDepositService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/credit/guarantees")
public class GuaranteeDepositController {

    @Autowired
    private GuaranteeDepositService guaranteeService;

    @GetMapping
    public ResponseEntity<List<GuaranteeTransactionDTO>> getAllGuarantees(
            @RequestParam(required = false) Long agencyId
    ) {
        if (agencyId != null) {
            return ResponseEntity.ok(guaranteeService.getTransactionsByAgency(agencyId));
        }
        return ResponseEntity.ok(guaranteeService.getAllTransactions());
    }

    @PostMapping("/deposit")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<GuaranteeTransactionDTO> createDeposit(
            @RequestBody GuaranteeTransactionRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(guaranteeService.createDepositTransaction(req, username));
    }

    @PostMapping("/reduction")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<GuaranteeTransactionDTO> createReduction(
            @RequestBody GuaranteeTransactionRequest req,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(guaranteeService.createReductionTransaction(req, username));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<GuaranteeTransactionDTO> approveGuarantee(
            @PathVariable Long id,
            Authentication auth
    ) {
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(guaranteeService.approveGuaranteeTransaction(id, username));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPANY', 'ACCOUNTANT')")
    public ResponseEntity<GuaranteeTransactionDTO> rejectGuarantee(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication auth
    ) {
        String reason = body.get("reason");
        String username = auth != null ? auth.getName() : "ADMIN";
        return ResponseEntity.ok(guaranteeService.rejectGuaranteeTransaction(id, reason, username));
    }
}

