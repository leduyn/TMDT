package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.entity.Ward;
import com.anhtin.tmdt.backend.modules.region.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/wards")
@CrossOrigin(origins = "*")
@SuppressWarnings("null")
public class WardController {

    @Autowired
    private WardRepository wardRepository;

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public Ward getWard(@PathVariable Long id) {
        return wardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ward not found"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public Ward updateWard(@PathVariable Long id, @RequestBody Ward body) {
        Ward ward = wardRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ward not found"));
        if (body.getName() != null) ward.setName(body.getName());
        if (body.getDistrictName() != null) ward.setDistrictName(body.getDistrictName());
        if (body.getCodename() != null) ward.setCodename(body.getCodename());
        if (body.getDivisionType() != null) ward.setDivisionType(body.getDivisionType());
        return wardRepository.save(ward);
    }
}
