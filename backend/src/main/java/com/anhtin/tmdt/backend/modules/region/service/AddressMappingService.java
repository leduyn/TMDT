package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.MapWardRequest;
import com.anhtin.tmdt.backend.modules.region.dto.CurrentRegionDTO;
import com.anhtin.tmdt.backend.modules.region.dto.UnmappedLegacyWardDTO;
import com.anhtin.tmdt.backend.modules.region.dto.WardMappingDTO;
import com.anhtin.tmdt.backend.modules.region.entity.*;
import com.anhtin.tmdt.backend.modules.region.repository.*;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import com.anhtin.tmdt.backend.modules.region.engine.FuzzyMatcher;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class AddressMappingService {

    @Autowired private LegacyWardRepository legacyWardRepository;
    @Autowired private LegacyDistrictRepository legacyDistrictRepository;
    @Autowired private LegacyProvinceRepository legacyProvinceRepository;
    @Autowired private CurrentWardRepository currentWardRepository;
    @Autowired private WardMappingRepository wardMappingRepository;
    @Autowired private RegionCacheManager cacheManager;
    @Autowired private AddressNormalizer normalizer;
    @Autowired private FuzzyMatcher fuzzyMatcher;

    public List<UnmappedLegacyWardDTO> getUnmappedLegacyWards(Long provinceCode) {
        List<LegacyWard> allLegacyWards;
        if (provinceCode != null) {
            LegacyProvince province = legacyProvinceRepository.findByCode(provinceCode).orElse(null);
            if (province == null) return List.of();
            List<LegacyDistrict> districts = legacyDistrictRepository.findByProvinceId(province.getId());
            Set<Long> districtIds = districts.stream().map(LegacyDistrict::getId).collect(Collectors.toSet());
            allLegacyWards = legacyWardRepository.findAll().stream()
                .filter(w -> districtIds.contains(w.getDistrict().getId()))
                .toList();
        } else {
            allLegacyWards = legacyWardRepository.findAll();
        }

        Set<Long> mappedLegacyWardIds = wardMappingRepository.findAll().stream()
            .map(wm -> wm.getLegacyWard().getId())
            .collect(Collectors.toSet());

        return allLegacyWards.stream()
            .filter(w -> !mappedLegacyWardIds.contains(w.getId()))
            .map(w -> {
                UnmappedLegacyWardDTO dto = new UnmappedLegacyWardDTO();
                dto.setId(w.getId());
                dto.setCode(w.getCode());
                dto.setName(w.getName());
                dto.setDistrictName(w.getDistrict().getName());
                dto.setProvinceName(w.getDistrict().getProvince().getName());
                dto.setProvinceCode(w.getDistrict().getProvince().getCode());
                return dto;
            })
            .toList();
    }

    public List<CurrentRegionDTO> suggestCurrentWards(Long legacyWardCode, Long provinceCode) {
        LegacyWard legacyWard = legacyWardRepository.findByCode(legacyWardCode).orElse(null);
        if (legacyWard == null) return List.of();

        String normalized = normalizer.normalizeForSearch(legacyWard.getName());
        String normalizedShort = legacyWard.getName().replaceAll("(?i)^(Phường|Xã|Thị trấn)\\s*", "").trim();

        List<CurrentWard> candidates;
        if (provinceCode != null) {
            CurrentProvince province = cacheManager.getCurrentProvincesByCode().get(provinceCode);
            if (province == null) return List.of();
            candidates = cacheManager.getCurrentWardsList().stream()
                .filter(cw -> cw.getProvince().getId().equals(province.getId()))
                .toList();
        } else {
            candidates = cacheManager.getCurrentWardsList();
        }

        List<ScoredSuggestion> scored = new ArrayList<>();
        for (CurrentWard cw : candidates) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, cw.getNameSearch());
            if (score < 0.3) {
                // Try matching short name (without prefix)
                String cwShort = cw.getName().replaceAll("(?i)^(Phường|Xã|Thị trấn)\\s*", "").trim();
                score = fuzzyMatcher.getSimilarityScore(
                    normalizer.normalizeForSearch(normalizedShort),
                    normalizer.normalizeForSearch(cwShort)
                );
            }
            scored.add(new ScoredSuggestion(score, cw));
        }

        scored.sort(Comparator.comparingDouble(ScoredSuggestion::score).reversed());

        return scored.stream()
            .filter(s -> s.score > 0.3)
            .limit(10)
            .map(s -> new CurrentRegionDTO(
                s.ward.getId(), s.ward.getCode(), s.ward.getName(),
                s.ward.getCodename(), s.ward.getDivisionType(), s.ward.getNameSearch()
            ))
            .toList();
    }

    @Transactional
    public void createMapping(MapWardRequest request) {
        LegacyWard legacyWard = legacyWardRepository.findByCode(request.getLegacyWardCode())
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phường cũ với code: " + request.getLegacyWardCode()));
        CurrentWard currentWard = currentWardRepository.findByCode(request.getCurrentWardCode())
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy phường mới với code: " + request.getCurrentWardCode()));

        WardMapping existing = wardMappingRepository
            .findByLegacyWardIdAndCurrentWardId(legacyWard.getId(), currentWard.getId())
            .orElse(null);
        if (existing != null) {
            return; // Already mapped
        }

        WardMapping wm = new WardMapping();
        wm.setLegacyWard(legacyWard);
        wm.setCurrentWard(currentWard);
        wardMappingRepository.save(wm);
    }

    public List<WardMappingDTO> getAllWardMappings() {
        return wardMappingRepository.findAll().stream()
            .map(this::toWardMappingDTO)
            .collect(Collectors.toList());
    }

    @Transactional
    public void deleteWardMapping(Long id) {
        WardMapping mapping = wardMappingRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy ward mapping với id " + id));
        mapping.setDeletedAt(java.time.LocalDateTime.now());
        wardMappingRepository.save(mapping);
        cacheManager.reload();
    }

    private WardMappingDTO toWardMappingDTO(WardMapping wm) {
        WardMappingDTO dto = new WardMappingDTO();
        dto.setId(wm.getId());
        if (wm.getLegacyWard() != null) {
            dto.setLegacyWardCode(wm.getLegacyWard().getCode());
            dto.setLegacyWardName(wm.getLegacyWard().getName());
            dto.setLegacyDivisionType(wm.getLegacyWard().getDivisionType());
        }
        if (wm.getCurrentWard() != null) {
            dto.setCurrentWardCode(wm.getCurrentWard().getCode());
            dto.setCurrentWardName(wm.getCurrentWard().getName());
            dto.setCurrentDivisionType(wm.getCurrentWard().getDivisionType());
            if (wm.getCurrentWard().getProvince() != null) {
                dto.setCurrentProvinceName(wm.getCurrentWard().getProvince().getName());
                dto.setCurrentProvinceCode(wm.getCurrentWard().getProvince().getCode());
            }
        }
        dto.setCreatedAt(wm.getCreatedAt());
        return dto;
    }

    private record ScoredSuggestion(double score, CurrentWard ward) {}
}
