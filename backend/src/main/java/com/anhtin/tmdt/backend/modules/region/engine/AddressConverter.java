package com.anhtin.tmdt.backend.modules.region.engine;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.AddressConvertResponse;
import com.anhtin.tmdt.backend.modules.region.dto.CandidateLegacyWardDTO;
import com.anhtin.tmdt.backend.modules.region.dto.CurrentRegionDTO;
import com.anhtin.tmdt.backend.modules.region.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
public class AddressConverter {

    @Autowired private RegionCacheManager cacheManager;
    @Autowired private AddressNormalizer normalizer;
    @Autowired private AddressParser parser;
    @Autowired private FuzzyMatcher fuzzyMatcher;

    private static final double SIMILARITY_THRESHOLD = 0.5;

    public AddressConvertResponse convert(String addressText, String direction) {
        AddressConvertResponse response = new AddressConvertResponse();
        response.setOriginalAddress(addressText);

        if (!cacheManager.isLoaded()) {
            response.setSuccess(false);
            response.setMessage("Dữ liệu địa chính chưa được tải vào bộ nhớ đệm.");
            return response;
        }

        String normalizedText = normalizer.normalize(addressText);

        boolean isLegacyToCurrent = "LEGACY_TO_CURRENT".equalsIgnoreCase(direction);

        if (isLegacyToCurrent) {
            String[] rawParts = normalizedText.split(",");
            String[] parts = new String[rawParts.length];
            for (int i = 0; i < rawParts.length; i++) {
                parts[i] = rawParts[i].trim();
            }
            AddressParser.ParsedAddress identified = parser.identifyByCrossTable(parts);
            return convertLegacyToCurrent(identified, addressText);
        } else {
            AddressParser.ParsedAddress parsed = parser.parse(normalizedText);
            return convertCurrentToLegacy(parsed, addressText);
        }
    }

    private AddressConvertResponse convertLegacyToCurrent(AddressParser.ParsedAddress parsed, String rawAddress) {
        AddressConvertResponse response = new AddressConvertResponse();
        response.setOriginalAddress(rawAddress);

        System.out.println("[AddressConverter] === convertLegacyToCurrent ===");
        System.out.println("[AddressConverter] Parsed: province=\"" + parsed.getProvince()
            + "\", district=\"" + parsed.getDistrict()
            + "\", ward=\"" + parsed.getWard()
            + "\", street=\"" + parsed.getStreetAddress() + "\"");
        System.out.println("[AddressConverter] LegacyProvinces in cache: " + cacheManager.getLegacyProvincesList().size());
        System.out.println("[AddressConverter] CurrentProvinces in cache: " + cacheManager.getCurrentProvincesList().size());
        System.out.println("[AddressConverter] LegacyDistricts in cache: " + cacheManager.getLegacyDistrictsList().size());
        System.out.println("[AddressConverter] LegacyWards in cache: " + cacheManager.getLegacyWardsList().size());

        // 1. Find legacy province
        LegacyProvince legacyProvince = findBestLegacyProvince(parsed.getProvince());
        System.out.println("[AddressConverter] findBestLegacyProvince(\"" + parsed.getProvince() + "\") = "
            + (legacyProvince != null ? legacyProvince.getName() + " (code=" + legacyProvince.getCode() + ")" : "null"));

        // If legacy province not found, try finding current province directly from parsed text
        if (legacyProvince == null) {
            CurrentProvince cp = findBestCurrentProvince(parsed.getProvince());
            if (cp != null) {
                response.setSuccess(true);
                response.setTargetProvince(cp.getName());
                response.setTargetProvinceCode(cp.getCode());
                response.setConvertedAddress(rawAddress);
                response.setMessage("Chuyển đổi một phần: tìm thấy Tỉnh/Thành phố trong hệ thống mới.");
                response.setOriginalProvince(parsed.getProvince());
                response.setOriginalDistrict(parsed.getDistrict());
                response.setOriginalWard(parsed.getWard());
                return response;
            }
            // Both lookups failed — return parsed text as-is
            response.setSuccess(true);
            response.setConvertedAddress(rawAddress);
            response.setMessage("Chuyển đổi một phần: không xác định được đơn vị hành chính trong cơ sở dữ liệu. Địa chỉ được giữ nguyên.");
            response.setOriginalProvince(parsed.getProvince());
            response.setOriginalDistrict(parsed.getDistrict());
            response.setOriginalWard(parsed.getWard());
            return response;
        }

        // 2. Find legacy district (used as hint for ward matching)
        String wardText = parsed.getWard();
        String districtText = parsed.getDistrict();

        LegacyDistrict legacyDistrict = findBestLegacyDistrict(districtText, legacyProvince.getId());
        System.out.println("[AddressConverter] findBestLegacyDistrict(district=\"" + districtText + "\") = "
            + (legacyDistrict != null ? legacyDistrict.getName() : "null"));
        if (legacyDistrict == null && !wardText.isEmpty()) {
            legacyDistrict = findBestLegacyDistrict(wardText, legacyProvince.getId());
            System.out.println("[AddressConverter] findBestLegacyDistrict(ward=\"" + wardText + "\") = "
                + (legacyDistrict != null ? legacyDistrict.getName() : "null"));
        }
        if (legacyDistrict == null && !wardText.isEmpty()) {
            LegacyWard foundWard = findBestLegacyWardAcrossDistricts(wardText, legacyProvince.getId());
            if (foundWard != null) {
                legacyDistrict = findBestLegacyDistrict(foundWard.getDistrict().getName(), legacyProvince.getId());
                if (legacyDistrict == null) legacyDistrict = foundWard.getDistrict();
            }
        }
        if (legacyDistrict == null && !districtText.isEmpty()) {
            LegacyWard foundWard = findBestLegacyWardAcrossDistricts(districtText, legacyProvince.getId());
            if (foundWard != null) {
                legacyDistrict = foundWard.getDistrict();
            }
        }

        // 3. Find legacy ward
        LegacyWard legacyWard = null;
        if (legacyDistrict != null) {
            legacyWard = findBestLegacyWard(wardText, legacyDistrict.getId());
            System.out.println("[AddressConverter] findBestLegacyWard(ward=\"" + wardText + "\") = "
                + (legacyWard != null ? legacyWard.getName() : "null"));
            if (legacyWard == null && !districtText.isEmpty() && !districtText.equals(wardText)) {
                legacyWard = findBestLegacyWard(districtText, legacyDistrict.getId());
                System.out.println("[AddressConverter] findBestLegacyWard(district=\"" + districtText + "\") = "
                    + (legacyWard != null ? legacyWard.getName() : "null"));
            }
            if (legacyWard == null) {
                String bestWardText = wardText.toLowerCase().contains("phuong") ? wardText : districtText;
                if (!bestWardText.isEmpty()) {
                    legacyWard = findBestLegacyWard(bestWardText, legacyDistrict.getId());
                }
            }
            if (legacyWard == null && !wardText.isEmpty() && legacyProvince != null) {
                legacyWard = findBestLegacyWardAcrossDistricts(wardText, legacyProvince.getId());
                if (legacyWard != null && legacyDistrict == null) {
                    legacyDistrict = legacyWard.getDistrict();
                }
            }
        }

        // 4. LegacyProvince -> CurrentProvince
        CurrentProvince currentProvince = null;
        List<Long> currProvCodes = cacheManager.getProvinceLegacyToCurrent().get(legacyProvince.getCode());
        boolean hasProvinceMapping = currProvCodes != null && !currProvCodes.isEmpty();
        System.out.println("[AddressConverter] Province mapping for code " + legacyProvince.getCode() + ": " + currProvCodes);
        if (hasProvinceMapping) {
            currentProvince = cacheManager.getCurrentProvincesByCode().get(currProvCodes.get(0));
            System.out.println("[AddressConverter] currentProvince from mapping: "
                + (currentProvince != null ? currentProvince.getName() : "null"));
        }
        if (currentProvince == null) {
            currentProvince = findBestCurrentProvince(legacyProvince.getName());
            System.out.println("[AddressConverter] currentProvince from findBestCurrentProvince(\"" + legacyProvince.getName() + "\"): "
                + (currentProvince != null ? currentProvince.getName() : "null"));
            // Verify bidirectional mapping: the matched current province must also map back to this legacy province
            if (currentProvince != null) {
                List<Long> backMap = cacheManager.getProvinceCurrentToLegacy().get(currentProvince.getCode());
                if (backMap == null || !backMap.contains(legacyProvince.getCode())) {
                    System.out.println("[AddressConverter] Fuzzy province match rejected: no bidirectional mapping. "
                        + "Legacy \"" + legacyProvince.getName() + "\"(" + legacyProvince.getCode()
                        + ") -> Current \"" + currentProvince.getName() + "\"(" + currentProvince.getCode() + ")");
                    currentProvince = null;
                }
            }
        }

        // 5. Try to infer current province via legacy ward's mapping (only if province-level mapping exists)
        if (currentProvince == null && hasProvinceMapping && legacyWard != null) {
            List<Long> currWardCodes = cacheManager.getWardLegacyToCurrent().get(legacyWard.getCode());
            System.out.println("[AddressConverter] Trying to infer province via ward mapping for code "
                + legacyWard.getCode() + ": " + currWardCodes);
            if (currWardCodes != null && !currWardCodes.isEmpty()) {
                CurrentWard mappedWard = cacheManager.getCurrentWardsByCode().get(currWardCodes.get(0));
                if (mappedWard != null && mappedWard.getProvince() != null) {
                    currentProvince = mappedWard.getProvince();
                    System.out.println("[AddressConverter] Inferred current province from ward mapping: "
                        + currentProvince.getName() + " (code=" + currentProvince.getCode() + ")");
                }
            }
        }

        // 5b. Try to infer current province via any ward in the same district (only if province-level mapping exists)
        if (currentProvince == null && hasProvinceMapping && legacyDistrict != null) {
            System.out.println("[AddressConverter] Trying to infer province via district's ward mappings for districtId="
                + legacyDistrict.getId());
            for (LegacyWard lw : cacheManager.getLegacyWardsList()) {
                if (lw.getDistrict() != null && lw.getDistrict().getId().equals(legacyDistrict.getId())) {
                    List<Long> wCodes = cacheManager.getWardLegacyToCurrent().get(lw.getCode());
                    if (wCodes != null && !wCodes.isEmpty()) {
                        CurrentWard anyMappedWard = cacheManager.getCurrentWardsByCode().get(wCodes.get(0));
                        if (anyMappedWard != null && anyMappedWard.getProvince() != null) {
                            currentProvince = anyMappedWard.getProvince();
                            System.out.println("[AddressConverter] Inferred current province from district's ward mapping: "
                                + currentProvince.getName() + " (code=" + currentProvince.getCode() + ")");
                            break;
                        }
                    }
                }
            }
        }

        // If current province still not found, return legacy data as-is (fallback)
        if (currentProvince == null) {
            System.out.println("[AddressConverter] Current province not found in current system (v2). Returning legacy data as fallback.");
            response.setSuccess(true);
            response.setOriginalProvince(legacyProvince.getName());
            response.setOriginalProvinceCode(legacyProvince.getCode());
            if (legacyDistrict != null) {
                response.setOriginalDistrict(legacyDistrict.getName());
                response.setOriginalDistrictCode(legacyDistrict.getCode());
            }
            if (legacyWard != null) {
                response.setOriginalWard(legacyWard.getName());
                response.setOriginalWardCode(legacyWard.getCode());
            }
            response.setTargetProvince(legacyProvince.getName());
            response.setTargetProvinceCode(legacyProvince.getCode());
            if (legacyDistrict != null) {
                response.setTargetDistrict(legacyDistrict.getName());
                response.setTargetDistrictCode(legacyDistrict.getCode());
            }
            String formatted = parsed.getStreetAddress();
            if (legacyWard != null) formatted += ", " + legacyWard.getName();
            if (legacyDistrict != null) formatted += ", " + legacyDistrict.getName();
            if (legacyProvince != null) formatted += ", " + legacyProvince.getName();
            response.setConvertedAddress(formatted);
            response.setLegacyFullAddress(formatted);
            response.setMessage("Chuyển đổi một phần: tỉnh không tồn tại trong hệ thống hành chính mới. Địa chỉ được giữ nguyên theo hệ thống cũ.");
            return response;
        }

    // 6. LegacyWard -> CurrentWard (via mapping table first; fallback to fuzzy match if no mapping)
        CurrentWard currentWard = null;
        if (legacyWard != null) {
            List<Long> currWardCodes = cacheManager.getWardLegacyToCurrent().get(legacyWard.getCode());
            System.out.println("[AddressConverter] Ward mapping for code " + legacyWard.getCode() + ": " + currWardCodes);
            if (currWardCodes != null && !currWardCodes.isEmpty()) {
                currentWard = cacheManager.getCurrentWardsByCode().get(currWardCodes.get(0));
                if (currentWard != null) {
                    System.out.println("[AddressConverter] Using mapped current ward: \""
                        + currentWard.getName() + "\"");
                }
            }
            // Fallback: fuzzy match by name within province when no mapping exists
            if (currentWard == null) {
                String wardSearch = normalizer.normalizeForSearch(legacyWard.getName());
                CurrentWard best = null;
                double bestScore = 0.0;
                for (CurrentWard cw : cacheManager.getCurrentWardsList()) {
                    if (cw.getProvince().getId().equals(currentProvince.getId())) {
                        double score = fuzzyMatcher.getSimilarityScore(wardSearch, cw.getNameSearch());
                        if (score > bestScore) {
                            bestScore = score;
                            best = cw;
                        }
                    }
                }
                if (bestScore >= 0.5) {
                    currentWard = best;
                    System.out.println("[AddressConverter] Fuzzy fallback found current ward: \""
                        + currentWard.getName() + "\" (sim=" + bestScore + ")");
                }
            }
        }
        System.out.println("[AddressConverter] Final: legacyProvince=" + (legacyProvince != null ? legacyProvince.getName() : "null")
            + ", legacyDistrict=" + (legacyDistrict != null ? legacyDistrict.getName() : "null")
            + ", legacyWard=" + (legacyWard != null ? legacyWard.getName() : "null")
            + ", currentProvince=" + (currentProvince != null ? currentProvince.getName() : "null")
            + ", currentWard=" + (currentWard != null ? currentWard.getName() : "null"));

        // 7. Build candidate current wards list from identified legacy ward's mappings
        if (legacyDistrict != null && currentProvince != null) {
            List<CurrentRegionDTO> candidates = new ArrayList<>();
            Set<Long> seenCurrentCodes = new HashSet<>();

            if (legacyWard != null) {
                // Show only current wards mapped from the identified legacy ward
                List<Long> mappedCodes = cacheManager.getWardLegacyToCurrent().get(legacyWard.getCode());
                if (mappedCodes != null) {
                    for (Long code : mappedCodes) {
                        if (!seenCurrentCodes.contains(code)) {
                            seenCurrentCodes.add(code);
                            CurrentWard cw = cacheManager.getCurrentWardsByCode().get(code);
                            if (cw != null && cw.getProvince().getId().equals(currentProvince.getId())) {
                                candidates.add(new CurrentRegionDTO(
                                    cw.getId(), cw.getCode(), cw.getName(),
                                    cw.getCodename(), cw.getDivisionType(), cw.getNameSearch()
                                ));
                            }
                        }
                    }
                }
            } else {
                // Fallback: collect all current wards mapped from any legacy ward in the same district
                for (LegacyWard lw : cacheManager.getLegacyWardsList()) {
                    if (lw.getDistrict() != null && lw.getDistrict().getId().equals(legacyDistrict.getId())) {
                        List<Long> mappedCodes = cacheManager.getWardLegacyToCurrent().get(lw.getCode());
                        if (mappedCodes != null) {
                            for (Long code : mappedCodes) {
                                if (!seenCurrentCodes.contains(code)) {
                                    seenCurrentCodes.add(code);
                                    CurrentWard cw = cacheManager.getCurrentWardsByCode().get(code);
                                    if (cw != null && cw.getProvince().getId().equals(currentProvince.getId())) {
                                        candidates.add(new CurrentRegionDTO(
                                            cw.getId(), cw.getCode(), cw.getName(),
                                            cw.getCodename(), cw.getDivisionType(), cw.getNameSearch()
                                        ));
                                    }
                                }
                            }
                        }
                    }
                }
            }
            response.setCandidateCurrentWards(candidates);
        }

        // 9. Set original (legacy) parsed fields
        response.setOriginalProvince(legacyProvince.getName());
        response.setOriginalProvinceCode(legacyProvince.getCode());
        if (legacyDistrict != null) {
            response.setOriginalDistrict(legacyDistrict.getName());
            response.setOriginalDistrictCode(legacyDistrict.getCode());
        }
        if (legacyWard != null) {
            response.setOriginalWard(legacyWard.getName());
            response.setOriginalWardCode(legacyWard.getCode());
        }

        // 7. Build legacy full address from original (legacy) parsed data
        String legacyFull = parsed.getStreetAddress();
        if (legacyWard != null) legacyFull += ", " + legacyWard.getName();
        if (legacyDistrict != null) legacyFull += ", " + legacyDistrict.getName();
        if (legacyProvince != null) legacyFull += ", " + legacyProvince.getName();
        response.setLegacyFullAddress(legacyFull);

        // 8. Build response (current system: province + ward only, no district)
        return buildCurrentResponse(response, currentProvince, currentWard, parsed.getStreetAddress());
    }

    private AddressConvertResponse convertCurrentToLegacy(AddressParser.ParsedAddress parsed, String rawAddress) {
        AddressConvertResponse response = new AddressConvertResponse();
        response.setOriginalAddress(rawAddress);

        // 1. Find current province
        CurrentProvince currentProvince = findBestCurrentProvince(parsed.getProvince());

        // If current province not found, try finding legacy province directly from parsed text
        if (currentProvince == null) {
            LegacyProvince lp = findBestLegacyProvince(parsed.getProvince());
            if (lp != null) {
                response.setSuccess(true);
                response.setTargetProvince(lp.getName());
                response.setTargetProvinceCode(lp.getCode());
                response.setConvertedAddress(rawAddress);
                response.setMessage("Chuyển đổi một phần: tìm thấy Tỉnh/Thành phố trong hệ thống cũ.");
                response.setOriginalProvince(parsed.getProvince());
                response.setOriginalDistrict(parsed.getDistrict());
                response.setOriginalWard(parsed.getWard());
                return response;
            }
            // Both lookups failed — return parsed text as-is
            response.setSuccess(true);
            response.setConvertedAddress(rawAddress);
            response.setMessage("Chuyển đổi một phần: không xác định được đơn vị hành chính trong cơ sở dữ liệu. Địa chỉ được giữ nguyên.");
            response.setOriginalProvince(parsed.getProvince());
            response.setOriginalDistrict(parsed.getDistrict());
            response.setOriginalWard(parsed.getWard());
            return response;
        }

        // 2. Current system has no district — ward is directly under province.
        // Only match via mapping table, DO NOT fuzzy match by name.
        String wardText = parsed.getWard();

        CurrentWard currentWard = null;
        if (!wardText.isEmpty()) {
            currentWard = findBestCurrentWardByProvince(wardText, currentProvince.getId());
        }
        if (currentWard == null && !parsed.getDistrict().isEmpty()) {
            currentWard = findBestCurrentWardByProvince(parsed.getDistrict(), currentProvince.getId());
        }

        // 3. CurrentProvince -> LegacyProvince
        LegacyProvince legacyProvince = null;
        List<Long> legProvCodes = cacheManager.getProvinceCurrentToLegacy().get(currentProvince.getCode());
        if (legProvCodes != null && !legProvCodes.isEmpty()) {
            legacyProvince = cacheManager.getLegacyProvincesByCode().get(legProvCodes.get(0));
        }
        if (legacyProvince == null) {
            legacyProvince = findBestLegacyProvince(currentProvince.getName());
        }
        // Try to infer legacy province via current ward's mapping
        if (legacyProvince == null && currentWard != null) {
            List<Long> legWardCodes = cacheManager.getWardCurrentToLegacy().get(currentWard.getCode());
            System.out.println("[AddressConverter] Trying to infer legacy province via ward mapping for code "
                + currentWard.getCode() + ": " + legWardCodes);
            if (legWardCodes != null && !legWardCodes.isEmpty()) {
                LegacyWard mappedWard = cacheManager.getLegacyWardsByCode().get(legWardCodes.get(0));
                if (mappedWard != null && mappedWard.getDistrict() != null
                    && mappedWard.getDistrict().getProvince() != null) {
                    legacyProvince = mappedWard.getDistrict().getProvince();
                    System.out.println("[AddressConverter] Inferred legacy province from ward mapping: "
                        + legacyProvince.getName() + " (code=" + legacyProvince.getCode() + ")");
                }
            }
        }
        // If legacy province not found, return current data as-is (fallback)
        if (legacyProvince == null) {
            System.out.println("[AddressConverter] Legacy province not found in legacy system (v1). Returning current data as fallback.");
            response.setSuccess(true);
            response.setOriginalProvince(currentProvince.getName());
            response.setOriginalProvinceCode(currentProvince.getCode());
            if (currentWard != null) {
                response.setOriginalWard(currentWard.getName());
                response.setOriginalWardCode(currentWard.getCode());
            }
            response.setTargetProvince(currentProvince.getName());
            response.setTargetProvinceCode(currentProvince.getCode());
            String formatted = parsed.getStreetAddress();
            if (currentWard != null) formatted += ", " + currentWard.getName();
            if (currentProvince != null) formatted += ", " + currentProvince.getName();
            response.setConvertedAddress(formatted);
            response.setLegacyFullAddress(formatted);
            response.setMessage("Chuyển đổi một phần: tỉnh không tồn tại trong hệ thống hành chính cũ. Địa chỉ được giữ nguyên theo hệ thống mới.");
            return response;
        }

        // 4. CurrentWard -> LegacyWard (via mapping table first, fallback to fuzzy match)
        LegacyWard legacyWard = null;
        LegacyDistrict legacyDistrict = null;
        List<CandidateLegacyWardDTO> candidateLegacyWards = new ArrayList<>();

        if (currentWard != null) {
            List<Long> legWardCodes = cacheManager.getWardCurrentToLegacy().get(currentWard.getCode());
            if (legWardCodes != null && !legWardCodes.isEmpty()) {
                for (Long code : legWardCodes) {
                    LegacyWard lw = cacheManager.getLegacyWardsByCode().get(code);
                    if (lw != null) {
                        // Verify the mapped legacy ward's name is similar to the current ward name
                        String currentWardNorm = normalizer.normalizeForSearch(currentWard.getName());
                        String legacyWardNorm = normalizer.normalizeForSearch(lw.getName());
                        double nameSim = fuzzyMatcher.getSimilarityScore(currentWardNorm, legacyWardNorm);
                        if (nameSim >= 0.5 && legacyWard == null) {
                            legacyWard = lw;
                        }
                        CandidateLegacyWardDTO dto = new CandidateLegacyWardDTO(
                            lw.getCode(),
                            lw.getName(),
                            lw.getDistrict() != null ? lw.getDistrict().getCode() : null,
                            lw.getDistrict() != null ? lw.getDistrict().getName() : "",
                            lw.getDistrict() != null && lw.getDistrict().getProvince() != null ? lw.getDistrict().getProvince().getCode() : null,
                            lw.getDistrict() != null && lw.getDistrict().getProvince() != null ? lw.getDistrict().getProvince().getName() : ""
                        );
                        candidateLegacyWards.add(dto);
                    }
                }
            }
            // Fallback: try fuzzy matching by name across all legacy wards in the province
            if (legacyWard == null) {
                String wardSearch = normalizer.normalizeForSearch(currentWard.getName());
                LegacyWard best = null;
                double bestScore = 0.0;
                for (LegacyWard lw : cacheManager.getLegacyWardsList()) {
                    if (lw.getDistrict().getProvince().getId().equals(legacyProvince.getId())) {
                        double score = fuzzyMatcher.getSimilarityScore(wardSearch, lw.getNameSearch());
                        if (score > bestScore) {
                            bestScore = score;
                            best = lw;
                        }
                    }
                }
                if (bestScore >= 0.5) {
                    legacyWard = best;
                    System.out.println("[AddressConverter] Fuzzy fallback found legacy ward: \""
                        + legacyWard.getName() + "\" (sim=" + bestScore + ")");
                }
            }
        }
        response.setCandidateLegacyWards(candidateLegacyWards);

        // 5. Infer legacy district from legacy ward
        if (legacyWard != null) {
            legacyDistrict = legacyWard.getDistrict();
        }
        if (legacyDistrict == null && legacyProvince != null && !parsed.getDistrict().isEmpty()) {
            legacyDistrict = findBestLegacyDistrict(parsed.getDistrict(), legacyProvince.getId());
        }

        // 6. Set original (current) parsed fields
        response.setOriginalProvince(currentProvince.getName());
        response.setOriginalProvinceCode(currentProvince.getCode());
        if (currentWard != null) {
            response.setOriginalWard(currentWard.getName());
            response.setOriginalWardCode(currentWard.getCode());
        }

        // 7. Build response (legacy system: province + district + ward)
        // If legacy province not found, use current province name/code as fallback
        if (legacyProvince == null && currentProvince != null) {
            response.setTargetProvince(currentProvince.getName());
            response.setTargetProvinceCode(currentProvince.getCode());
        }
        response = buildLegacyResponse(response, legacyProvince, legacyDistrict, legacyWard, parsed.getStreetAddress());
        // In CURRENT_TO_LEGACY, convertedAddress is already the legacy full address
        response.setLegacyFullAddress(response.getConvertedAddress());
        return response;
    }

    // --- Build Response Helpers ---

    private AddressConvertResponse buildCurrentResponse(AddressConvertResponse response,
            CurrentProvince province, CurrentWard ward, String street) {
        boolean isPartial = false;

        // Check if targetProvince was already set as fallback (from legacy data)
        String targetProvinceName = response.getTargetProvince();
        Long targetProvinceCode = response.getTargetProvinceCode();

        if (province == null && targetProvinceName == null) {
            isPartial = true;
        } else if (province == null && targetProvinceName != null) {
            // target was set from legacy fallback
            isPartial = true;
        }

        response.setSuccess(true);
        if (province != null) {
            response.setTargetProvince(province.getName());
            response.setTargetProvinceCode(province.getCode());
        }
        // else targetProvince already set from legacy fallback in caller

        if (ward != null) {
            response.setTargetWard(ward.getName());
            response.setTargetWardCode(ward.getCode());
        }

        String formatted = "";
        if (!street.isEmpty()) formatted += street;
        if (ward != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += ward.getName();
        }
        String provinceName = (province != null) ? province.getName() : targetProvinceName;
        if (provinceName != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += provinceName;
        }
        response.setConvertedAddress(formatted);

        if (isPartial && targetProvinceName != null) {
            response.setMessage("Chuyển đổi một phần: tỉnh được giữ nguyên từ dữ liệu cũ (không tìm thấy trong hệ thống mới).");
        } else if (isPartial) {
            response.setMessage("Chuyển đổi một phần: không tìm thấy đơn vị hành chính phù hợp trong hệ thống mới.");
        } else if (ward != null) {
            response.setMessage("Chuyển đổi thành công.");
        } else {
            response.setMessage("Chuyển đổi một phần: chỉ xác định được Tỉnh/Thành phố.");
        }

        return response;
    }

    private AddressConvertResponse buildLegacyResponse(AddressConvertResponse response,
            LegacyProvince province, LegacyDistrict district, LegacyWard ward, String street) {
        boolean isPartial = false;

        String targetProvinceName = response.getTargetProvince();
        Long targetProvinceCode = response.getTargetProvinceCode();

        if (province == null && targetProvinceName == null) {
            isPartial = true;
        } else if (province == null && targetProvinceName != null) {
            isPartial = true;
        }

        response.setSuccess(true);
        if (province != null) {
            response.setTargetProvince(province.getName());
            response.setTargetProvinceCode(province.getCode());
        }
        // else targetProvince already set from current province fallback in caller

        if (district != null) {
            response.setTargetDistrict(district.getName());
            response.setTargetDistrictCode(district.getCode());
        }

        if (ward != null) {
            response.setTargetWard(ward.getName());
            response.setTargetWardCode(ward.getCode());
        }

        String formatted = "";
        if (!street.isEmpty()) formatted += street;
        if (ward != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += ward.getName();
        }
        if (district != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += district.getName();
        }
        String provinceName = (province != null) ? province.getName() : targetProvinceName;
        if (provinceName != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += provinceName;
        }
        response.setConvertedAddress(formatted);

        if (isPartial && targetProvinceName != null) {
            response.setMessage("Chuyển đổi một phần: tỉnh được giữ nguyên từ dữ liệu mới (không tìm thấy trong hệ thống cũ).");
        } else if (isPartial) {
            response.setMessage("Chuyển đổi một phần: không tìm thấy đơn vị hành chính phù hợp trong hệ thống cũ.");
        } else if (province != null && district != null && ward != null) {
            response.setMessage("Chuyển đổi thành công.");
        } else if (province != null && district != null) {
            response.setMessage("Chuyển đổi một phần: chỉ xác định được Tỉnh/Thành phố và Quận/Huyện.");
        } else {
            response.setMessage("Chuyển đổi một phần: chỉ xác định được Tỉnh/Thành phố.");
        }

        return response;
    }

    // --- Provider Search Methods ---

    private CurrentProvince findBestCurrentProvince(String text) {
        String normalized = normalizer.normalizeForSearch(text);
        List<AddressAlias> aliasList = cacheManager.getAliasMap().get(normalized);
        AddressAlias alias = (aliasList == null || aliasList.isEmpty()) ? null : aliasList.get(0);
        if (alias != null && "PROVINCE".equalsIgnoreCase(alias.getEntityType())) {
            CurrentProvince cp = cacheManager.getCurrentProvincesByCode().get(alias.getEntityCode());
            if (cp != null) return cp;
        }

        CurrentProvince best = null;
        double bestScore = 0.0;
        for (CurrentProvince cp : cacheManager.getCurrentProvincesList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, cp.getNameSearch());
            if (score > bestScore) {
                bestScore = score;
                best = cp;
            }
        }
        if (bestScore >= SIMILARITY_THRESHOLD && best != null && bestScore < 1.0) {
            // Verify match via core name (without "tỉnh"/"thành phố" prefix) to avoid false positives
            String inputCore = normalized.replaceAll("^(tinh|thanh pho|tp)\\s+", "").trim();
            String matchCore = best.getNameSearch().replaceAll("^(tinh|thanh pho|tp)\\s+", "").trim();
            double coreScore = fuzzyMatcher.getSimilarityScore(inputCore, matchCore);
            if (coreScore < 0.85) {
                System.out.println("[AddressConverter] findBestCurrentProvince rejected: core name mismatch"
                    + " input=\"" + inputCore + "\" vs match=\"" + matchCore + "\" (coreScore=" + coreScore + ")");
                return null;
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }

    private LegacyProvince findBestLegacyProvince(String text) {
        String normalized = normalizer.normalizeForSearch(text);
        List<AddressAlias> aliasList = cacheManager.getAliasMap().get(normalized);
        AddressAlias alias = (aliasList == null || aliasList.isEmpty()) ? null : aliasList.get(0);
        if (alias != null && "PROVINCE".equalsIgnoreCase(alias.getEntityType())) {
            LegacyProvince lp = cacheManager.getLegacyProvincesByCode().get(alias.getEntityCode());
            if (lp != null) return lp;
        }

        LegacyProvince best = null;
        double bestScore = 0.0;
        for (LegacyProvince lp : cacheManager.getLegacyProvincesList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, lp.getNameSearch());
            if (score > bestScore) {
                bestScore = score;
                best = lp;
            }
        }
        if (bestScore >= SIMILARITY_THRESHOLD && best != null && bestScore < 1.0) {
            String inputCore = normalized.replaceAll("^(tinh|thanh pho|tp)\\s+", "").trim();
            String matchCore = best.getNameSearch().replaceAll("^(tinh|thanh pho|tp)\\s+", "").trim();
            double coreScore = fuzzyMatcher.getSimilarityScore(inputCore, matchCore);
            if (coreScore < 0.85) {
                System.out.println("[AddressConverter] findBestLegacyProvince rejected: core name mismatch"
                    + " input=\"" + inputCore + "\" vs match=\"" + matchCore + "\" (coreScore=" + coreScore + ")");
                return null;
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }

    private LegacyDistrict findBestLegacyDistrict(String text, Long provinceId) {
        if (text == null || text.isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        List<AddressAlias> aliasList = cacheManager.getAliasMap().get(normalized);
        AddressAlias alias = (aliasList == null || aliasList.isEmpty()) ? null : aliasList.get(0);
        if (alias != null && "DISTRICT".equalsIgnoreCase(alias.getEntityType())) {
            LegacyDistrict ld = cacheManager.getLegacyDistrictsByCode().get(alias.getEntityCode());
            if (ld != null && ld.getProvince().getId().equals(provinceId)) return ld;
        }

        LegacyDistrict best = null;
        double bestScore = 0.0;
        for (LegacyDistrict ld : cacheManager.getLegacyDistrictsList()) {
            if (ld.getProvince().getId().equals(provinceId)) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, ld.getNameSearch());
                if (score > bestScore) {
                    bestScore = score;
                    best = ld;
                }
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }

    private LegacyWard findBestLegacyWard(String text, Long districtId) {
        if (text == null || text.isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        List<AddressAlias> aliasList = cacheManager.getAliasMap().get(normalized);
        AddressAlias alias = (aliasList == null || aliasList.isEmpty()) ? null : aliasList.get(0);
        if (alias != null && "WARD".equalsIgnoreCase(alias.getEntityType())) {
            LegacyWard lw = cacheManager.getLegacyWardsByCode().get(alias.getEntityCode());
            if (lw != null && lw.getDistrict().getId().equals(districtId)) return lw;
        }

        LegacyWard best = null;
        double bestScore = 0.0;
        for (LegacyWard lw : cacheManager.getLegacyWardsList()) {
            if (lw.getDistrict().getId().equals(districtId)) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, lw.getNameSearch());
                if (score > bestScore) {
                    bestScore = score;
                    best = lw;
                }
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }

    private LegacyWard findBestLegacyWardAcrossDistricts(String text, Long provinceId) {
        if (text == null || text.isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        LegacyWard best = null;
        double bestScore = 0.0;
        for (LegacyWard lw : cacheManager.getLegacyWardsList()) {
            if (lw.getDistrict().getProvince().getId().equals(provinceId)) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, lw.getNameSearch());
                if (score > bestScore) {
                    bestScore = score;
                    best = lw;
                }
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }

    // --- Current Ward Search (by province, no district) ---

    private CurrentWard findBestCurrentWardByProvince(String text, Long provinceId) {
        if (text == null || text.isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        List<AddressAlias> aliasList = cacheManager.getAliasMap().get(normalized);
        AddressAlias alias = (aliasList == null || aliasList.isEmpty()) ? null : aliasList.get(0);
        if (alias != null && "WARD".equalsIgnoreCase(alias.getEntityType())) {
            CurrentWard cw = cacheManager.getCurrentWardsByCode().get(alias.getEntityCode());
            if (cw != null && cw.getProvince().getId().equals(provinceId)) return cw;
        }

        CurrentWard best = null;
        double bestScore = 0.0;
        for (CurrentWard cw : cacheManager.getCurrentWardsList()) {
            if (cw.getProvince().getId().equals(provinceId)) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, cw.getNameSearch());
                if (score > bestScore) {
                    bestScore = score;
                    best = cw;
                }
            }
        }
        return bestScore >= SIMILARITY_THRESHOLD ? best : null;
    }
}
