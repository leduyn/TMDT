package com.anhtin.tmdt.backend.modules.region.controller;

import com.anhtin.tmdt.backend.modules.region.service.LocationSyncService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/regions")
public class LocationSyncController {

    @Autowired
    private LocationSyncService syncService;

    @jakarta.annotation.PostConstruct
    public void init() {
        System.out.println("--- LocationSyncController LOADED ---");
    }

    @PostMapping("/sync-provinces")
    public Map<String, String> syncProvinces(@RequestParam(defaultValue = "false") boolean wait) {
        if (wait) {
            syncService.syncProvinces();
            return Map.of("message", "Đã đồng bộ tỉnh/thành thành công.");
        }
        new Thread(() -> syncService.syncProvinces()).start();
        return Map.of("message", "Quá trình đồng bộ tỉnh thành đã bắt đầu.");
    }

    @PostMapping("/sync-wards")
    public Map<String, String> syncWards(@RequestParam(defaultValue = "false") boolean wait) {
        if (wait) {
            syncService.syncWards();
            return Map.of("message", "Đã đồng bộ phường/xã thành công.");
        }
        new Thread(() -> syncService.syncWards()).start();
        return Map.of("message", "Quá trình đồng bộ phường xã và legacy IDs đã bắt đầu.");
    }

    @PostMapping("/sync-districts")
    public Map<String, String> syncDistricts(@RequestParam(defaultValue = "false") boolean wait) {
        if (wait) {
            syncService.syncDistricts();
            return Map.of("message", "Đã đồng bộ quận/huyện thành công.");
        }
        new Thread(() -> syncService.syncDistricts()).start();
        return Map.of("message", "Quá trình đồng bộ quận huyện đã bắt đầu.");
    }
}
