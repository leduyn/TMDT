package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.entity.Ward;
import com.anhtin.tmdt.backend.modules.region.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/districts")
@CrossOrigin(origins = "*")
@SuppressWarnings("null")
public class DistrictController {

    @Autowired
    private WardRepository wardRepository;

    @GetMapping
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<String> getDistricts(@RequestParam Long provinceId) {
        return wardRepository.findDistinctDistrictNamesByProvinceId(provinceId);
    }

    @GetMapping("/wards")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public List<Ward> getWards(@RequestParam Long provinceId, @RequestParam String districtName) {
        return wardRepository.findByProvinceIdAndDistrictName(provinceId, districtName);
    }

    @PutMapping("/rename")
    @PreAuthorize("hasAnyRole('COMPANY', 'ADMIN')")
    public ResponseEntity<?> renameDistrict(@RequestBody Map<String, String> body) {
        String oldName = body.get("oldName");
        String newName = body.get("newName");
        if (oldName == null || newName == null || oldName.isBlank() || newName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "oldName và newName là bắt buộc"));
        }
        List<Ward> wards = wardRepository.findByDistrictName(oldName);
        for (Ward w : wards) {
            w.setDistrictName(newName);
        }
        wardRepository.saveAll(wards);
        return ResponseEntity.ok(Map.of("message", "Đã đổi tên " + oldName + " thành " + newName + " (" + wards.size() + " phường/xã)"));
    }
}
