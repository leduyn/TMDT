package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.AddressEnrichResult;
import com.anhtin.tmdt.backend.modules.region.dto.AddressEnrichRequest;
import com.anhtin.tmdt.backend.modules.region.dto.WardCandidate;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import com.anhtin.tmdt.backend.modules.region.engine.AddressParser;
import com.anhtin.tmdt.backend.modules.region.engine.FuzzyMatcher;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyDistrict;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyWard;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyDistrictRepository;
import com.anhtin.tmdt.backend.modules.region.repository.LegacyWardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AddressEnrichmentService {

    private static final double WARD_SIMILARITY_THRESHOLD = 0.5;

    @Autowired private AddressParser addressParser;
    @Autowired private AddressNormalizer normalizer;
    @Autowired private FuzzyMatcher fuzzyMatcher;
    @Autowired private RegionCacheManager cacheManager;
    @Autowired private LegacyDistrictRepository legacyDistrictRepository;
    @Autowired private LegacyWardRepository legacyWardRepository;
    @Autowired private BoundaryService boundaryService;

    public AddressEnrichResult enrich(AddressEnrichRequest request) {
        AddressEnrichResult result = new AddressEnrichResult();

        // 1. Parse address text
        AddressParser.ParsedAddress parsed = addressParser.parse(request.getAddressText());
        result.setStreetAddress(parsed.getStreetAddress());

        // 2. Boundary lookup from coordinates
        BoundaryService.BoundaryResult boundary = null;
        if (request.getLatitude() != null && request.getLongitude() != null) {
            boundary = boundaryService.lookup(request.getLongitude(), request.getLatitude());
        }

        // 3. Determine province
        Long provinceCode = null;
        String provinceName = null;

        if (boundary != null && boundary.getProvinceCode() != null) {
            provinceCode = boundary.getProvinceCode();
            provinceName = boundary.getProvinceName();
        } else if (request.getHintProvinceCode() != null) {
            provinceCode = request.getHintProvinceCode();
            var lp = cacheManager.getLegacyProvincesByCode().get(provinceCode);
            if (lp != null) provinceName = lp.getName();
        } else if (!parsed.getProvince().isEmpty()) {
            var lp = findBestLegacyProvince(parsed.getProvince());
            if (lp != null) {
                provinceCode = lp.getCode();
                provinceName = lp.getName();
            }
        }

        if (provinceCode != null) {
            result.setProvinceCode(provinceCode);
            result.setProvinceName(provinceName);
        }

        // 4. Determine district
        Long districtCode = null;
        String districtName = null;

        // Try boundary
        if (boundary != null && boundary.getProvinceCode() != null && boundary.getDistrictName() != null) {
            String bDistName = boundary.getDistrictName();
            var candidates = legacyDistrictRepository.findByProvinceCode(boundary.getProvinceCode());
            LegacyDistrict best = findBestFuzzy(candidates, bDistName, LegacyDistrict::getNameSearch);
            if (best != null) {
                districtCode = best.getCode();
                districtName = best.getName();
            } else if (!candidates.isEmpty()) {
                LegacyDistrict first = candidates.get(0);
                districtCode = first.getCode();
                districtName = first.getName();
            } else {
                districtName = boundary.getDistrictName();
            }
        }

        // Try hint
        if (districtCode == null && request.getHintDistrictCode() != null) {
            var ld = legacyDistrictRepository.findByCode(request.getHintDistrictCode());
            if (ld.isPresent()) {
                districtCode = ld.get().getCode();
                districtName = ld.get().getName();
            }
        }

        // Try parsed text
        if (districtCode == null && !parsed.getDistrict().isEmpty() && provinceCode != null) {
            var lp = cacheManager.getLegacyProvincesByCode().get(provinceCode);
            if (lp != null) {
                var candidates = legacyDistrictRepository.findByProvinceId(lp.getId());
                LegacyDistrict best = findBestFuzzy(candidates, parsed.getDistrict(), LegacyDistrict::getNameSearch);
                if (best != null) {
                    districtCode = best.getCode();
                    districtName = best.getName();
                }
            }
        }

        if (districtCode != null) {
            result.setDistrictCode(districtCode);
            result.setDistrictName(districtName);
        } else if (districtName != null) {
            result.setDistrictName(districtName);
        }

        // 5. Determine ward
        Long wardCode = null;
        String wardName = null;
        List<WardCandidate> wardCandidates = new ArrayList<>();

        String wardText = parsed.getWard();
        if (wardText.isEmpty()) {
            wardText = parsed.getDistrict();
        }

        if (!wardText.isEmpty() && districtCode != null) {
            // Find district entity by code to get its ID
            Optional<LegacyDistrict> distOpt = legacyDistrictRepository.findByCode(districtCode);
            if (distOpt.isPresent()) {
                Long districtId = distOpt.get().getId();
                List<LegacyWard> allWardsInDistrict = legacyWardRepository.findByDistrictId(districtId);

                // Fuzzy match
                String wardNormalized = normalizer.normalizeForSearch(wardText);
                List<ScoredWard> scored = new ArrayList<>();
                for (LegacyWard w : allWardsInDistrict) {
                    double score = fuzzyMatcher.getSimilarityScore(wardNormalized, w.getNameSearch());
                    if (score >= WARD_SIMILARITY_THRESHOLD) {
                        scored.add(new ScoredWard(score, w));
                    } else {
                        String wShort = w.getName().replaceAll("(?i)^(Phường|Xã|Thị trấn)\\s*", "").trim();
                        String wardShort = wardText.replaceAll("(?i)^(Phường|Xã|Thị trấn|P\\.?|X\\.?)\\s*", "").trim();
                        score = fuzzyMatcher.getSimilarityScore(
                            normalizer.normalizeForSearch(wardShort),
                            normalizer.normalizeForSearch(wShort));
                        if (score >= WARD_SIMILARITY_THRESHOLD) {
                            scored.add(new ScoredWard(score, w));
                        }
                    }
                }

                scored.sort(Comparator.comparingDouble(ScoredWard::score).reversed());

                if (!scored.isEmpty()) {
                    LegacyWard best = scored.get(0).ward();
                    wardCode = best.getCode();
                    wardName = best.getName();
                }

                for (ScoredWard sw : scored) {
                    LegacyWard w = sw.ward();
                    wardCandidates.add(new WardCandidate(
                        w.getCode(), w.getName(),
                        w.getDistrict().getName(), w.getDistrict().getCode(),
                        w.getDistrict().getProvince().getName(), w.getDistrict().getProvince().getCode(),
                        sw.score()
                    ));
                }

                // Limit candidates
                if (wardCandidates.size() > 10) {
                    wardCandidates = wardCandidates.subList(0, 10);
                }
            }
        }

        if (wardCode != null) {
            result.setWardCode(wardCode);
            result.setWardName(wardName);
        } else if (!wardCandidates.isEmpty()) {
            result.setWardName(wardCandidates.get(0).getName());
        } else if (!wardText.isEmpty()) {
            result.setWardName(wardText);
        }

        result.setWardCandidates(wardCandidates);

        // 6. Set coordinates
        if (request.getLatitude() != null) result.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) result.setLongitude(request.getLongitude());

        // 7. Build message
        StringBuilder msg = new StringBuilder();
        if (provinceCode != null) msg.append("Xác định được Tỉnh/TP. ");
        if (districtCode != null) msg.append("Xác định được Quận/Huyện. ");
        if (wardCode != null) msg.append("Xác định được Phường/Xã. ");
        if (wardCandidates.size() > 1 && wardCode == null) {
            msg.append("Phường/Xã không khớp chính xác, vui lòng chọn từ danh sách gợi ý.");
        } else if (provinceCode == null && districtCode == null) {
            msg.append("Không xác định được đơn vị hành chính.");
        }

        result.setSuccess(true);
        result.setMessage(msg.toString().trim());
        return result;
    }

    private com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince findBestLegacyProvince(String text) {
        String normalized = normalizer.normalizeForSearch(text);
        var best = cacheManager.getLegacyProvincesList().stream()
            .map(lp -> {
                double score = fuzzyMatcher.getSimilarityScore(normalized, lp.getNameSearch());
                return new Object[]{score, lp};
            })
            .filter(arr -> (double) arr[0] >= 0.5)
            .max(Comparator.comparingDouble(arr -> (double) arr[0]))
            .map(arr -> (com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince) arr[1])
            .orElse(null);
        return best;
    }

    private <T> T findBestFuzzy(List<T> candidates, String text,
                                 java.util.function.Function<T, String> searchFieldExtractor) {
        if (text == null || text.isEmpty() || candidates.isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        T best = null;
        double bestScore = 0;
        for (T c : candidates) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, searchFieldExtractor.apply(c));
            if (score > bestScore) {
                bestScore = score;
                best = c;
            }
        }
        return bestScore >= 0.5 ? best : null;
    }

    private record ScoredWard(double score, LegacyWard ward) {}
}
