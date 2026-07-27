package com.anhtin.tmdt.backend.modules.region.engine;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.dto.AddressConvertResponse;
import com.anhtin.tmdt.backend.modules.region.dto.CandidateLegacyWardDTO;
import com.anhtin.tmdt.backend.modules.region.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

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
        AddressParser.ParsedAddress parsed = parser.parse(normalizedText);

        boolean isLegacyToCurrent = "LEGACY_TO_CURRENT".equalsIgnoreCase(direction);

        if (isLegacyToCurrent) {
            return convertLegacyToCurrent(parsed, addressText);
        } else {
            return convertCurrentToLegacy(parsed, addressText);
        }
    }

    private AddressConvertResponse convertLegacyToCurrent(AddressParser.ParsedAddress parsed, String rawAddress) {
        AddressConvertResponse response = new AddressConvertResponse();
        response.setOriginalAddress(rawAddress);

        // 1. Find legacy province
        LegacyProvince legacyProvince = findBestLegacyProvince(parsed.getProvince());
        if (legacyProvince == null) {
            response.setSuccess(false);
            response.setMessage("Không tìm thấy Tỉnh/Thành phố cũ phù hợp.");
            return response;
        }

        // 2. Find legacy district (used as hint for ward matching)
        String wardText = parsed.getWard();
        String districtText = parsed.getDistrict();

        LegacyDistrict legacyDistrict = findBestLegacyDistrict(districtText, legacyProvince.getId());
        if (legacyDistrict == null && !wardText.isEmpty()) {
            legacyDistrict = findBestLegacyDistrict(wardText, legacyProvince.getId());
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
            if (legacyWard == null && !districtText.isEmpty() && !districtText.equals(wardText)) {
                legacyWard = findBestLegacyWard(districtText, legacyDistrict.getId());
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
        if (currProvCodes != null && !currProvCodes.isEmpty()) {
            currentProvince = cacheManager.getCurrentProvincesByCode().get(currProvCodes.get(0));
        }
        if (currentProvince == null) {
            currentProvince = findBestCurrentProvince(legacyProvince.getName());
        }

    // 5. LegacyWard -> CurrentWard (via mapping table only — DO NOT fuzzy match by name)
        CurrentWard currentWard = null;
        if (legacyWard != null) {
            List<Long> currWardCodes = cacheManager.getWardLegacyToCurrent().get(legacyWard.getCode());
            if (currWardCodes != null && !currWardCodes.isEmpty()) {
                currentWard = cacheManager.getCurrentWardsByCode().get(currWardCodes.get(0));
            }
        }

        // 6. Set original (legacy) parsed fields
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

        // 7. Build response (current system: province + ward only, no district)
        return buildCurrentResponse(response, currentProvince, currentWard, parsed.getStreetAddress());
    }

    private AddressConvertResponse convertCurrentToLegacy(AddressParser.ParsedAddress parsed, String rawAddress) {
        AddressConvertResponse response = new AddressConvertResponse();
        response.setOriginalAddress(rawAddress);

        // 1. Find current province
        CurrentProvince currentProvince = findBestCurrentProvince(parsed.getProvince());
        if (currentProvince == null) {
            response.setSuccess(false);
            response.setMessage("Không tìm thấy Tỉnh/Thành phố hiện tại phù hợp.");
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

        // 4. CurrentWard -> LegacyWard (via mapping table only)
        LegacyWard legacyWard = null;
        LegacyDistrict legacyDistrict = null;
        List<CandidateLegacyWardDTO> candidateLegacyWards = new ArrayList<>();

        if (currentWard != null) {
            List<Long> legWardCodes = cacheManager.getWardCurrentToLegacy().get(currentWard.getCode());
            if (legWardCodes != null && !legWardCodes.isEmpty()) {
                for (Long code : legWardCodes) {
                    LegacyWard lw = cacheManager.getLegacyWardsByCode().get(code);
                    if (lw != null) {
                        if (legacyWard == null) {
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
        return buildLegacyResponse(response, legacyProvince, legacyDistrict, legacyWard, parsed.getStreetAddress());
    }

    // --- Build Response Helpers ---

    private AddressConvertResponse buildCurrentResponse(AddressConvertResponse response,
            CurrentProvince province, CurrentWard ward, String street) {
        if (province == null) {
            response.setSuccess(false);
            response.setMessage("Không tìm thấy đơn vị hành chính phù hợp.");
            return response;
        }

        response.setSuccess(true);
        response.setTargetProvince(province.getName());
        response.setTargetProvinceCode(province.getCode());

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
        if (province != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += province.getName();
        }
        response.setConvertedAddress(formatted);

        if (ward != null) {
            response.setMessage("Chuyển đổi thành công.");
        } else {
            response.setMessage("Chuyển đổi một phần: chỉ xác định được Tỉnh/Thành phố.");
        }

        return response;
    }

    private AddressConvertResponse buildLegacyResponse(AddressConvertResponse response,
            LegacyProvince province, LegacyDistrict district, LegacyWard ward, String street) {
        if (province == null) {
            response.setSuccess(false);
            response.setMessage("Không tìm thấy đơn vị hành chính phù hợp.");
            return response;
        }

        response.setSuccess(true);
        response.setTargetProvince(province.getName());
        response.setTargetProvinceCode(province.getCode());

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
        if (province != null) {
            if (!formatted.isEmpty()) formatted += ", ";
            formatted += province.getName();
        }
        response.setConvertedAddress(formatted);

        if (province != null && district != null && ward != null) {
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
