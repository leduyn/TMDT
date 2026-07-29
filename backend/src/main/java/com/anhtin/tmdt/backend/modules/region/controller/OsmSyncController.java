package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.dto.OsmProvinceStatusDTO;
import com.anhtin.tmdt.backend.modules.region.dto.OsmSyncRequest;
import com.anhtin.tmdt.backend.modules.region.dto.PaginatedAddressesDTO;
import com.anhtin.tmdt.backend.modules.region.service.OsmSyncService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/address/osm")
@CrossOrigin(origins = "*")
public class OsmSyncController {

    @Autowired
    private OsmSyncService osmSyncService;

    @PostMapping("/sync")
    public Map<String, Object> startSync(@RequestBody(required = false) OsmSyncRequest request) {
        try {
            List<Long> codes = request != null ? request.getProvinceCodes() : null;
            return osmSyncService.startSync(codes);
        } catch (IllegalStateException e) {
            throw new SyncBusyException(e.getMessage());
        }
    }

    @GetMapping("/status")
    public List<OsmProvinceStatusDTO> getStatus() {
        return osmSyncService.getAllStatus();
    }

    @GetMapping("/addresses")
    public PaginatedAddressesDTO getAddresses(
            @RequestParam Long provinceCode,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return osmSyncService.getPaginatedAddresses(provinceCode, page, size);
    }

    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    static class SyncBusyException extends RuntimeException {
        SyncBusyException(String message) {
            super(message);
        }
    }

    @ExceptionHandler(SyncBusyException.class)
    @ResponseStatus(HttpStatus.TOO_MANY_REQUESTS)
    public Map<String, String> handleSyncBusy(SyncBusyException e) {
        return Map.of("status", "BUSY", "message", e.getMessage());
    }
}
