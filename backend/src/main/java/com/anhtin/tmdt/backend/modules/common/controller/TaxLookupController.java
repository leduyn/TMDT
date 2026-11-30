package com.anhtin.tmdt.backend.modules.common.controller;

import com.anhtin.tmdt.backend.modules.common.dto.TaxLookupResponse;
import com.anhtin.tmdt.backend.modules.common.service.TaxLookupService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tax")
@CrossOrigin(origins = "*")
public class TaxLookupController {

    @Autowired
    private TaxLookupService taxLookupService;

    @GetMapping("/lookup")
    public TaxLookupResponse lookup(@RequestParam String taxCode) {
        return taxLookupService.lookup(taxCode);
    }
}
