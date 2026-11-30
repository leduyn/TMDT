package com.anhtin.tmdt.backend.modules.inventory.service;

import com.anhtin.tmdt.backend.modules.inventory.dto.WarehouseDTO;
import com.anhtin.tmdt.backend.modules.inventory.entity.Warehouse;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseRepository;
import com.anhtin.tmdt.backend.modules.inventory.repository.WarehouseStockRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@SuppressWarnings("null")
public class WarehouseService {

    @Autowired
    private WarehouseRepository warehouseRepository;

    @Autowired
    private WarehouseStockRepository warehouseStockRepository;

    @Transactional
    public Warehouse ensureDefaultWarehouse() {
        return warehouseRepository.findFirstByIsDefaultTrue()
                .orElseGet(() -> {
                    List<Warehouse> all = warehouseRepository.findAllByOrderByIsDefaultDescIdAsc();
                    if (!all.isEmpty()) {
                        Warehouse first = all.get(0);
                        first.setDefault(true);
                        first.setActive(true);
                        return warehouseRepository.save(first);
                    }
                    Warehouse w = new Warehouse();
                    w.setCode("KHO-TONG");
                    w.setName("Kho Tổng");
                    w.setDefault(true);
                    w.setActive(true);
                    w.setNote("Kho mặc định hệ thống");
                    return warehouseRepository.save(w);
                });
    }

    @Transactional(readOnly = true)
    public Long resolveWarehouseId(Long requestedWarehouseId) {
        if (requestedWarehouseId != null) {
            return requestedWarehouseId;
        }
        return warehouseRepository.findFirstByIsDefaultTrue()
                .map(Warehouse::getId)
                .orElseGet(() -> warehouseRepository.findAllByOrderByIsDefaultDescIdAsc().stream()
                        .findFirst()
                        .map(Warehouse::getId)
                        .orElse(null));
    }

    @Transactional(readOnly = true)
    public List<WarehouseDTO.Item> listWarehouses(boolean activeOnly) {
        List<Warehouse> warehouses = activeOnly
                ? warehouseRepository.findByActiveTrueOrderByIsDefaultDescIdAsc()
                : warehouseRepository.findAllByOrderByIsDefaultDescIdAsc();

        Map<Long, long[]> statsByWh = new HashMap<>();
        for (Object[] row : warehouseStockRepository.summarizeByWarehouse()) {
            Long whId = ((Number) row[0]).longValue();
            long skuCount = ((Number) row[1]).longValue();
            long totalQty = ((Number) row[2]).longValue();
            statsByWh.put(whId, new long[]{skuCount, totalQty});
        }

        return warehouses.stream()
                .map(w -> {
                    long[] s = statsByWh.getOrDefault(w.getId(), new long[]{0L, 0L});
                    return new WarehouseDTO.Item(
                            w.getId(),
                            w.getCode(),
                            w.getName(),
                            w.getAddress(),
                            w.getProvinceName(),
                            w.getManagerName(),
                            w.getPhone(),
                            w.isDefault(),
                            w.isActive(),
                            w.getNote(),
                            s[0],
                            s[1],
                            w.getCreatedAt(),
                            w.getUpdatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public WarehouseDTO.Item createWarehouse(WarehouseDTO.Request request) {
        if (request.getCode() == null || request.getCode().isBlank()) {
            throw new RuntimeException("Mã kho không được để trống");
        }
        if (request.getName() == null || request.getName().isBlank()) {
            throw new RuntimeException("Tên kho không được để trống");
        }
        String code = request.getCode().trim().toUpperCase();
        if (warehouseRepository.existsByCode(code)) {
            throw new RuntimeException("Mã kho đã tồn tại: " + code);
        }

        boolean shouldBeDefault = Boolean.TRUE.equals(request.getIsDefault()) || warehouseRepository.count() == 0;
        if (shouldBeDefault) {
            clearDefaultFlag();
        }

        Warehouse w = new Warehouse();
        w.setCode(code);
        w.setName(request.getName().trim());
        w.setAddress(request.getAddress());
        w.setProvinceName(request.getProvinceName());
        w.setManagerName(request.getManagerName());
        w.setPhone(request.getPhone());
        w.setDefault(shouldBeDefault);
        w.setActive(request.getActive() == null || request.getActive());
        w.setNote(request.getNote());

        Warehouse saved = warehouseRepository.save(w);
        return toItem(saved, 0L, 0L);
    }

    @Transactional
    public WarehouseDTO.Item updateWarehouse(Long id, WarehouseDTO.Request request) {
        Warehouse w = warehouseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy kho #" + id));

        if (request.getCode() != null && !request.getCode().isBlank()) {
            String newCode = request.getCode().trim().toUpperCase();
            if (!newCode.equals(w.getCode()) && warehouseRepository.existsByCode(newCode)) {
                throw new RuntimeException("Mã kho đã tồn tại: " + newCode);
            }
            w.setCode(newCode);
        }
        if (request.getName() != null && !request.getName().isBlank()) {
            w.setName(request.getName().trim());
        }
        w.setAddress(request.getAddress());
        w.setProvinceName(request.getProvinceName());
        w.setManagerName(request.getManagerName());
        w.setPhone(request.getPhone());
        w.setNote(request.getNote());
        if (request.getActive() != null) {
            if (!request.getActive() && w.isDefault()) {
                throw new RuntimeException("Không thể vô hiệu hóa kho mặc định");
            }
            w.setActive(request.getActive());
        }
        if (Boolean.TRUE.equals(request.getIsDefault()) && !w.isDefault()) {
            clearDefaultFlag();
            w.setDefault(true);
            w.setActive(true);
        }

        Warehouse saved = warehouseRepository.save(w);
        long[] s = warehouseStockRepository.summarizeByWarehouse().stream()
                .filter(row -> ((Number) row[0]).longValue() == id)
                .findFirst()
                .map(row -> new long[]{((Number) row[1]).longValue(), ((Number) row[2]).longValue()})
                .orElse(new long[]{0L, 0L});
        return toItem(saved, s[0], s[1]);
    }

    @Transactional
    public WarehouseDTO.Item toggleStatus(Long id, boolean active) {
        WarehouseDTO.Request req = new WarehouseDTO.Request();
        req.setActive(active);
        Warehouse w = warehouseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy kho #" + id));
        if (!active && w.isDefault()) {
            throw new RuntimeException("Không thể ngừng hoạt động kho mặc định");
        }
        w.setActive(active);
        Warehouse saved = warehouseRepository.save(w);
        return toItem(saved, 0L, 0L);
    }

    private void clearDefaultFlag() {
        List<Warehouse> all = warehouseRepository.findAll();
        for (Warehouse existing : all) {
            if (existing.isDefault()) {
                existing.setDefault(false);
                warehouseRepository.save(existing);
            }
        }
    }

    private WarehouseDTO.Item toItem(Warehouse w, long skuCount, long totalOnHand) {
        return new WarehouseDTO.Item(
                w.getId(), w.getCode(), w.getName(), w.getAddress(), w.getProvinceName(),
                w.getManagerName(), w.getPhone(), w.isDefault(), w.isActive(), w.getNote(),
                skuCount, totalOnHand, w.getCreatedAt(), w.getUpdatedAt()
        );
    }
}

