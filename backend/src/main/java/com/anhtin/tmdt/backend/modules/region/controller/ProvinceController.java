package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.entity.Province;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/provinces")
@CrossOrigin(origins = "*")
@SuppressWarnings("null")
public class ProvinceController {

    @Autowired
    private ProvinceRepository provinceRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<Province> getAllProvinces(@RequestParam(required = false) String search) {
        List<Province> all = provinceRepository.findAll();
        if (search != null && !search.isBlank()) {
            String q = search.toLowerCase();
            return all.stream().filter(p -> p.getName().toLowerCase().contains(q)).toList();
        }
        return all;
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public Province getProvince(@PathVariable Long id) {
        return provinceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Province not found"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public Province updateProvince(@PathVariable Long id, @RequestBody Province body) {
        Province province = provinceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Province not found"));
        if (body.getName() != null) province.setName(body.getName());
        if (body.getCodename() != null) province.setCodename(body.getCodename());
        if (body.getDivisionType() != null) province.setDivisionType(body.getDivisionType());
        return provinceRepository.save(province);
    }
}
