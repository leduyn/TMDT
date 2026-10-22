package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.AddressConvertRequest;
import com.anhtin.tmdt.backend.modules.region.dto.AddressConvertResponse;
import com.anhtin.tmdt.backend.modules.region.dto.AddressSearchResponse;
import com.anhtin.tmdt.backend.modules.region.dto.CurrentRegionDTO;
import com.anhtin.tmdt.backend.modules.region.dto.LegacyRegionDTO;
import com.anhtin.tmdt.backend.modules.region.engine.AddressConverter;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import com.anhtin.tmdt.backend.modules.region.engine.FuzzyMatcher;
import com.anhtin.tmdt.backend.modules.region.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@SuppressWarnings("null")
public class AddressService {

    @Autowired private AddressConverter addressConverter;
    @Autowired private AddressNormalizer normalizer;
    @Autowired private FuzzyMatcher fuzzyMatcher;
    @Autowired private RegionCacheManager cacheManager;

    private static final int MAX_RESULTS = 20;

    public AddressConvertResponse convert(AddressConvertRequest request) {
        String direction = request.getDirection();
        if (direction == null || direction.isEmpty()) {
            direction = "LEGACY_TO_CURRENT";
        }
        return addressConverter.convert(request.getAddress(), direction);
    }

    public List<AddressSearchResponse> search(String query) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }

        String normalized = normalizer.normalizeForSearch(query);
        List<ScoredResult> results = new ArrayList<>();

        // Search provinces
        for (CurrentProvince p : cacheManager.getCurrentProvincesList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, p.getNameSearch());
            if (score > 0.3) {
                results.add(new ScoredResult(score, new AddressSearchResponse(
                    "PROVINCE", p.getName(), p.getCode(),
                    p.getDivisionType() + " " + p.getName(), ""
                )));
            }
        }

        // Search wards (current system: directly under province, no district)
        for (CurrentWard w : cacheManager.getCurrentWardsList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, w.getNameSearch());
            if (score > 0.3) {
                CurrentProvince parent = cacheManager.getCurrentProvincesByCode()
                    .values().stream()
                    .filter(cp -> cp.getId().equals(w.getProvince().getId()))
                    .findFirst().orElse(null);
                String parentName = parent != null ? parent.getName() : "";
                results.add(new ScoredResult(score, new AddressSearchResponse(
                    "WARD", w.getName(), w.getCode(),
                    w.getDivisionType() + " " + w.getName(), parentName
                )));
            }
        }

        results.sort(Comparator.comparingDouble(ScoredResult::score).reversed());

        return results.stream()
            .limit(MAX_RESULTS)
            .map(ScoredResult::response)
            .toList();
    }

    public List<AddressSearchResponse> autocomplete(String query, Long provinceCode) {
        if (query == null || query.trim().isEmpty()) {
            return List.of();
        }

        String normalized = normalizer.normalizeForSearch(query);
        List<ScoredResult> results = new ArrayList<>();

        if (provinceCode != null) {
            CurrentProvince province = cacheManager.getCurrentProvincesByCode().get(provinceCode);
            if (province != null) {
                // Search wards directly under this province
                for (CurrentWard w : cacheManager.getCurrentWardsList()) {
                    if (w.getProvince().getId().equals(province.getId())) {
                        double score = fuzzyMatcher.getSimilarityScore(normalized, w.getNameSearch());
                        if (score > 0.2) {
                            results.add(new ScoredResult(score, new AddressSearchResponse(
                                "WARD", w.getName(), w.getCode(),
                                w.getDivisionType() + " " + w.getName(), province.getName()
                            )));
                        }
                    }
                }
            }
        } else {
            return search(query);
        }

        results.sort(Comparator.comparingDouble(ScoredResult::score).reversed());

        return results.stream()
            .limit(MAX_RESULTS)
            .map(ScoredResult::response)
            .toList();
    }

    public List<CurrentRegionDTO> getCurrentProvinces() {
        return cacheManager.getCurrentProvincesList().stream()
            .map(p -> new CurrentRegionDTO(p.getId(), p.getCode(), p.getName(), p.getCodename(), p.getDivisionType(), p.getNameSearch()))
            .toList();
    }

    public List<CurrentRegionDTO> getCurrentWardsByProvince(Long provinceCode) {
        CurrentProvince province = cacheManager.getCurrentProvincesByCode().get(provinceCode);
        if (province == null) return List.of();

        return cacheManager.getCurrentWardsList().stream()
            .filter(w -> w.getProvince().getId().equals(province.getId()))
            .map(w -> new CurrentRegionDTO(w.getId(), w.getCode(), w.getName(), w.getCodename(), w.getDivisionType(), w.getNameSearch()))
            .toList();
    }

    public List<LegacyRegionDTO> getLegacyProvinces() {
        return cacheManager.getLegacyProvincesList().stream()
            .map(p -> new LegacyRegionDTO(p.getId(), p.getCode(), p.getName(), p.getCodename(), p.getDivisionType(), p.getNameSearch(), p.getLegacyCode()))
            .toList();
    }

    public List<LegacyRegionDTO> getLegacyDistricts(Long provinceCode) {
        LegacyProvince province = cacheManager.getLegacyProvincesByCode().get(provinceCode);
        if (province == null) return List.of();

        return cacheManager.getLegacyDistrictsList().stream()
            .filter(d -> d.getProvince().getId().equals(province.getId()))
            .map(d -> new LegacyRegionDTO(d.getId(), d.getCode(), d.getName(), d.getCodename(), d.getDivisionType(), d.getNameSearch(), null))
            .toList();
    }

    public List<LegacyRegionDTO> getLegacyWards(Long districtCode) {
        LegacyDistrict district = cacheManager.getLegacyDistrictsByCode().get(districtCode);
        if (district == null) return List.of();

        return cacheManager.getLegacyWardsList().stream()
            .filter(w -> w.getDistrict().getId().equals(district.getId()))
            .map(w -> new LegacyRegionDTO(w.getId(), w.getCode(), w.getName(), w.getCodename(), w.getDivisionType(), w.getNameSearch(), null))
            .toList();
    }

    private record ScoredResult(double score, AddressSearchResponse response) {}
}
