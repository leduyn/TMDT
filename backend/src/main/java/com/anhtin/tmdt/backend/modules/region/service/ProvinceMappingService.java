package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.CreateProvinceMappingRequest;
import com.anhtin.tmdt.backend.modules.region.dto.ProvinceMappingDTO;
import com.anhtin.tmdt.backend.modules.region.entity.CurrentProvince;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince;
import com.anhtin.tmdt.backend.modules.region.entity.ProvinceMapping;
import com.anhtin.tmdt.backend.modules.region.repository.ProvinceMappingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class ProvinceMappingService {

    @Autowired
    private ProvinceMappingRepository repository;

    @Autowired
    private RegionCacheManager cacheManager;

    public List<ProvinceMappingDTO> getAll() {
        return repository.findAll().stream()
            .map(this::toDTO)
            .collect(Collectors.toList());
    }

    @Transactional
    public ProvinceMappingDTO create(CreateProvinceMappingRequest request) {
        LegacyProvince legacy = cacheManager.getLegacyProvincesByCode().get(request.getLegacyProvinceCode());
        if (legacy == null) {
            throw new IllegalArgumentException("Không tìm thấy tỉnh cũ với mã " + request.getLegacyProvinceCode());
        }
        CurrentProvince current = cacheManager.getCurrentProvincesByCode().get(request.getCurrentProvinceCode());
        if (current == null) {
            throw new IllegalArgumentException("Không tìm thấy tỉnh mới với mã " + request.getCurrentProvinceCode());
        }

        boolean exists = repository.findByLegacyProvinceIdAndCurrentProvinceId(legacy.getId(), current.getId()).isPresent();
        if (exists) {
            throw new IllegalArgumentException("Mapping này đã tồn tại.");
        }

        ProvinceMapping mapping = new ProvinceMapping();
        mapping.setLegacyProvince(legacy);
        mapping.setCurrentProvince(current);
        mapping = repository.save(mapping);

        cacheManager.reload();
        return toDTO(mapping);
    }

    @Transactional
    public void delete(Long id) {
        ProvinceMapping mapping = repository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy mapping với id " + id));
        mapping.setDeletedAt(java.time.LocalDateTime.now());
        repository.save(mapping);

        cacheManager.reload();
    }

    private ProvinceMappingDTO toDTO(ProvinceMapping pm) {
        ProvinceMappingDTO dto = new ProvinceMappingDTO();
        dto.setId(pm.getId());
        if (pm.getLegacyProvince() != null) {
            dto.setLegacyProvinceCode(pm.getLegacyProvince().getCode());
            dto.setLegacyProvinceName(pm.getLegacyProvince().getName());
            dto.setLegacyDivisionType(pm.getLegacyProvince().getDivisionType());
        }
        if (pm.getCurrentProvince() != null) {
            dto.setCurrentProvinceCode(pm.getCurrentProvince().getCode());
            dto.setCurrentProvinceName(pm.getCurrentProvince().getName());
            dto.setCurrentDivisionType(pm.getCurrentProvince().getDivisionType());
        }
        dto.setCreatedAt(pm.getCreatedAt());
        return dto;
    }
}
