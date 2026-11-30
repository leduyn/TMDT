package com.anhtin.tmdt.backend.modules.credit.controller;

import com.anhtin.tmdt.backend.modules.credit.dto.CreditPolicyConfigDTO;
import com.anhtin.tmdt.backend.modules.credit.service.CreditPolicyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/credit/policy")
public class CreditPolicyController {

    @Autowired
    private CreditPolicyService creditPolicyService;

    @GetMapping
    public ResponseEntity<CreditPolicyConfigDTO> getPolicy() {
        return ResponseEntity.ok(creditPolicyService.getPolicyDTO());
    }

    @PutMapping
    @PreAuthorize("hasRole('COMPANY') or hasRole('ADMIN')")
    public ResponseEntity<CreditPolicyConfigDTO> updatePolicy(
            @RequestBody CreditPolicyConfigDTO request,
            Authentication authentication
    ) {
        String username = authentication != null ? authentication.getName() : "Admin";
        return ResponseEntity.ok(creditPolicyService.updatePolicy(request, username));
    }
}
