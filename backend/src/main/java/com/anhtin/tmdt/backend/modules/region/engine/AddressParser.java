package com.anhtin.tmdt.backend.modules.region.engine;

import com.anhtin.tmdt.backend.modules.region.cache.RegionCacheManager;
import com.anhtin.tmdt.backend.modules.region.entity.CurrentProvince;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyDistrict;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyProvince;
import com.anhtin.tmdt.backend.modules.region.entity.LegacyWard;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@SuppressWarnings("null")
public class AddressParser {

    @Autowired @Lazy
    private RegionCacheManager cacheManager;

    @Autowired @Lazy
    private AddressNormalizer normalizer;

    @Autowired @Lazy
    private FuzzyMatcher fuzzyMatcher;

    public static class ParsedAddress {
        private String streetAddress;
        private String ward;
        private String district;
        private String province;

        public ParsedAddress() {
            this.streetAddress = "";
            this.ward = "";
            this.district = "";
            this.province = "";
        }

        public ParsedAddress(String streetAddress, String ward, String district, String province) {
            this.streetAddress = streetAddress != null ? streetAddress.trim() : "";
            this.ward = ward != null ? ward.trim() : "";
            this.district = district != null ? district.trim() : "";
            this.province = province != null ? province.trim() : "";
        }

        public String getStreetAddress() { return streetAddress; }
        public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }
        public String getWard() { return ward; }
        public void setWard(String ward) { this.ward = ward; }
        public String getDistrict() { return district; }
        public void setDistrict(String district) { this.district = district; }
        public String getProvince() { return province; }
        public void setProvince(String province) { this.province = province; }
    }

    private static String stripDiacritics(String text) {
        if (text == null) return "";
        String temp = java.text.Normalizer.normalize(text, java.text.Normalizer.Form.NFD);
        return temp.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                   .replace("đ", "d").replace("Đ", "D").toLowerCase().trim();
    }

    private static boolean isWard(String text) {
        if (text == null || text.trim().isEmpty()) return false;
        String unaccented = stripDiacritics(text);
        return unaccented.startsWith("phuong ") || unaccented.equals("phuong")
            || unaccented.startsWith("p.") || unaccented.startsWith("p ")
            || unaccented.startsWith("xa ") || unaccented.equals("xa")
            || unaccented.startsWith("x.") || unaccented.startsWith("x ")
            || unaccented.startsWith("thi tran") || unaccented.startsWith("tt.") || unaccented.startsWith("tt ");
    }

    private static boolean isDistrict(String text) {
        if (text == null || text.trim().isEmpty()) return false;
        String unaccented = stripDiacritics(text);
        return unaccented.startsWith("quan ") || unaccented.equals("quan")
            || unaccented.startsWith("q.") || unaccented.startsWith("q ")
            || unaccented.startsWith("huyen ") || unaccented.equals("huyen")
            || unaccented.startsWith("h.") || unaccented.startsWith("h ")
            || unaccented.startsWith("thi xa") || unaccented.startsWith("tx.") || unaccented.startsWith("tx ");
    }

    private static boolean isProvince(String text) {
        if (text == null || text.trim().isEmpty()) return false;
        String unaccented = stripDiacritics(text);
        return unaccented.startsWith("tinh ") || unaccented.equals("tinh")
            || unaccented.startsWith("t.") || unaccented.startsWith("t ")
            || unaccented.startsWith("thanh pho") || unaccented.startsWith("tp.") || unaccented.startsWith("tp ")
            || unaccented.equals("hcm") || unaccented.equals("ha noi") || unaccented.equals("da nang");
    }

    public ParsedAddress parse(String addressText) {
        if (addressText == null || addressText.trim().isEmpty()) {
            return new ParsedAddress();
        }

        String[] rawParts = addressText.split(",|-|\\n");
        List<String> partsList = new ArrayList<>();
        for (String p : rawParts) {
            String trimmed = p.trim();
            if (!trimmed.isEmpty()) {
                partsList.add(trimmed);
            }
        }

        if (partsList.isEmpty()) {
            return new ParsedAddress();
        }

        String[] parts = partsList.toArray(new String[0]);
        int n = parts.length;

        // Check if any token has an administrative prefix
        boolean hasAdminPrefix = false;
        for (String part : parts) {
            if (isProvince(part) || isDistrict(part) || isWard(part)) {
                hasAdminPrefix = true;
                break;
            }
        }

        // If no admin prefix found and cache is loaded, use name-based lookup directly
        if (!hasAdminPrefix && normalizer != null && fuzzyMatcher != null
                && cacheManager != null && cacheManager.isLoaded()) {
            ParsedAddress lookupResult = parseByLookup(parts);
            if (lookupResult != null) {
                System.out.println("[AddressParser] Name-based lookup: "
                    + "street=\"" + lookupResult.streetAddress + "\", "
                    + "ward=\"" + lookupResult.ward + "\", "
                    + "district=\"" + lookupResult.district + "\", "
                    + "province=\"" + lookupResult.province + "\"");
                return lookupResult;
            } else {
                System.out.println("[AddressParser] Name-based lookup returned null, using heuristic");
            }
        }

        String streetAddress = "";
        String ward = "";
        String district = "";
        String province = "";

        // 1. Identify Province from rightmost token(s)
        int remEnd = n - 1;

        if (remEnd >= 1 && (parts[remEnd - 1].equalsIgnoreCase("TP") || parts[remEnd - 1].equalsIgnoreCase("Thành phố"))) {
            String combined = parts[remEnd - 1] + " " + parts[remEnd];
            if (isProvince(combined)) {
                province = combined;
                remEnd = remEnd - 2;
            } else {
                province = parts[remEnd];
                remEnd--;
            }
        } else {
            province = parts[remEnd];
            remEnd--;
        }

        // 2. Identify District & Ward from remaining rightmost tokens
        while (remEnd >= 0) {
            String token = parts[remEnd];

            if (district.isEmpty() && isDistrict(token)) {
                district = token;
                remEnd--;
                continue;
            }

            if (ward.isEmpty() && isWard(token)) {
                ward = token;
                remEnd--;
                continue;
            }

            // Fallback heuristics if token does not have explicit prefix
            if (district.isEmpty() && ward.isEmpty()) {
                if (remEnd >= 1) {
                    district = parts[remEnd];
                    ward = parts[remEnd - 1];
                    remEnd -= 2;
                    break;
                } else {
                    ward = parts[remEnd];
                    remEnd--;
                    break;
                }
            } else if (district.isEmpty() && isDistrict(token)) {
                district = token;
                remEnd--;
                continue;
            } else if (ward.isEmpty() && isWard(token)) {
                ward = token;
                remEnd--;
                continue;
            } else {
                break;
            }
        }

        // 3. Anything remaining from 0 to remEnd forms streetAddress
        if (remEnd >= 0) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i <= remEnd; i++) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(parts[i]);
            }
            streetAddress = sb.toString();
        }

        ParsedAddress result = new ParsedAddress(streetAddress, ward, district, province);
        System.out.println("[AddressParser] Input: \"" + addressText + "\" → "
            + "street=\"" + result.streetAddress + "\", "
            + "ward=\"" + result.ward + "\", "
            + "district=\"" + result.district + "\", "
            + "province=\"" + result.province + "\"");
        return result;
    }

    /**
     * Name-based fallback: match tokens against DB province/district/ward names
     * using fuzzy matching, without requiring administrative prefixes.
     */
    private ParsedAddress parseByLookup(String[] parts) {
        ParsedAddress result = tryParseByLookupLegacy(parts);
        if (result != null) return result;
        result = tryParseByLookupCurrent(parts);
        if (result != null) return result;
        return null;
    }

    /**
     * Try to match tokens using LegacyProvince names. Only returns a result
     * if at least a district is matched (otherwise fall through to heuristic).
     */
    private ParsedAddress tryParseByLookupLegacy(String[] parts) {
        for (int i = parts.length - 1; i >= 0; i--) {
            LegacyProvince matchedProvince = findBestLegacyProvince(parts[i]);
            if (matchedProvince == null) continue;

            Long provinceId = matchedProvince.getId();
            String provinceName = matchedProvince.getName();

            // Try matching district from tokens left of province
            for (int j = i - 1; j >= 0; j--) {
                LegacyDistrict matchedDistrict = findBestLegacyDistrict(parts[j], provinceId);
                if (matchedDistrict == null) continue;

                String districtName = matchedDistrict.getName();
                Long districtId = matchedDistrict.getId();
                int wardIdx = -1;
                String wardName = "";

                // Try matching ward from tokens left of district
                for (int k = j - 1; k >= 0; k--) {
                    LegacyWard matchedWard = findBestLegacyWard(parts[k], districtId);
                    if (matchedWard != null) {
                        wardName = matchedWard.getName();
                        wardIdx = k;
                        break;
                    }
                }

                int boundary = (wardIdx >= 0) ? wardIdx : j;
                String street = buildStreet(parts, boundary);

                return new ParsedAddress(street, wardName, districtName, provinceName);
            }

            // Province found but no district matched — do not return, let heuristic handle it.
        }
        return null;
    }

    /**
     * Try to match tokens using CurrentProvince names (new system).
     * Only returns a result if at least a district/ward is matched.
     */
    private ParsedAddress tryParseByLookupCurrent(String[] parts) {
        for (int i = parts.length - 1; i >= 0; i--) {
            CurrentProvince matchedProvince = findBestCurrentProvince(parts[i]);
            if (matchedProvince == null) continue;

            // Try matching district from tokens left of province
            for (int j = i - 1; j >= 0; j--) {
                LegacyDistrict matchedDistrict = findBestLegacyDistrict(parts[j], null);
                if (matchedDistrict == null) continue;

                // Verify district belongs to this province via legacy mapping
                if (!isDistrictInProvince(matchedDistrict, matchedProvince)) continue;

                String districtName = matchedDistrict.getName();
                Long districtId = matchedDistrict.getId();
                int wardIdx = -1;
                String wardName = "";

                for (int k = j - 1; k >= 0; k--) {
                    LegacyWard matchedWard = findBestLegacyWard(parts[k], districtId);
                    if (matchedWard != null) {
                        wardName = matchedWard.getName();
                        wardIdx = k;
                        break;
                    }
                }

                int boundary = (wardIdx >= 0) ? wardIdx : j;
                String street = buildStreet(parts, boundary);

                return new ParsedAddress(street, wardName, districtName, matchedProvince.getName());
            }
        }
        return null;
    }

    private boolean isDistrictInProvince(LegacyDistrict district, CurrentProvince province) {
        List<Long> legProvCodes = cacheManager.getProvinceCurrentToLegacy().get(province.getCode());
        if (legProvCodes != null) {
            for (Long legCode : legProvCodes) {
                if (district.getProvince().getCode().equals(legCode)) {
                    return true;
                }
            }
        }
        // Fallback: check if district's province name contains the province short name
        String shortName = province.getName()
            .replace("Tỉnh ", "").replace("Thành phố ", "").trim();
        return district.getProvince().getName().contains(shortName);
    }

    private String buildStreet(String[] parts, int boundary) {
        if (boundary <= 0) return "";
        StringBuilder sb = new StringBuilder();
        for (int p = 0; p < boundary; p++) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(parts[p]);
        }
        return sb.toString();
    }

    private LegacyProvince findBestLegacyProvince(String text) {
        if (text == null || text.trim().isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        LegacyProvince best = null;
        double bestScore = 0.0;
        for (LegacyProvince lp : cacheManager.getLegacyProvincesList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, lp.getNameSearch());
            if (score > bestScore) {
                bestScore = score;
                best = lp;
            }
        }
        return bestScore >= 0.5 ? best : null;
    }

    private CurrentProvince findBestCurrentProvince(String text) {
        if (text == null || text.trim().isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        CurrentProvince best = null;
        double bestScore = 0.0;
        for (CurrentProvince cp : cacheManager.getCurrentProvincesList()) {
            double score = fuzzyMatcher.getSimilarityScore(normalized, cp.getNameSearch());
            if (score > bestScore) {
                bestScore = score;
                best = cp;
            }
        }
        return bestScore >= 0.5 ? best : null;
    }

    private LegacyDistrict findBestLegacyDistrict(String text, Long provinceId) {
        if (text == null || text.trim().isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
        LegacyDistrict best = null;
        double bestScore = 0.0;
        for (LegacyDistrict ld : cacheManager.getLegacyDistrictsList()) {
            if (provinceId == null || ld.getProvince().getId().equals(provinceId)) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, ld.getNameSearch());
                if (score > bestScore) {
                    bestScore = score;
                    best = ld;
                }
            }
        }
        return bestScore >= 0.5 ? best : null;
    }

    private LegacyWard findBestLegacyWard(String text, Long districtId) {
        if (text == null || text.trim().isEmpty()) return null;
        String normalized = normalizer.normalizeForSearch(text);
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
        return bestScore >= 0.5 ? best : null;
    }

    /**
     * Cross-table identification: right-to-left, fuzzy match each token against
     * legacy_provinces and legacy_districts simultaneously. Picks the best match
     * across both tables. Then fills in missing units (ward from remaining tokens,
     * province from district, etc.).
     */
    public ParsedAddress identifyByCrossTable(String[] parts) {
        LegacyProvince matchedProvince = null;
        LegacyDistrict matchedDistrict = null;
        LegacyWard matchedWard = null;
        int unknownStart = parts.length;

        // Phase 1: right-to-left, identify province + district (cross-table)
        for (int i = parts.length - 1; i >= 0; i--) {
            String token = parts[i];
            String normalized = normalizer.normalizeForSearch(token);

            LegacyProvince bestP = null;
            double bestPScore = 0;
            for (LegacyProvince lp : cacheManager.getLegacyProvincesList()) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, lp.getNameSearch());
                if (score > bestPScore) {
                    bestPScore = score;
                    bestP = lp;
                }
            }

            LegacyDistrict bestD = null;
            double bestDScore = 0;
            for (LegacyDistrict ld : cacheManager.getLegacyDistrictsList()) {
                double score = fuzzyMatcher.getSimilarityScore(normalized, ld.getNameSearch());
                if (score > bestDScore) {
                    bestDScore = score;
                    bestD = ld;
                }
            }

            if (bestPScore >= 0.5 && bestPScore >= bestDScore && matchedProvince == null) {
                matchedProvince = bestP;
                unknownStart = i;
            } else if (bestDScore >= 0.5 && bestDScore > bestPScore && matchedDistrict == null) {
                matchedDistrict = bestD;
                unknownStart = i;
                if (matchedProvince == null && matchedDistrict != null) {
                    matchedProvince = matchedDistrict.getProvince();
                }
            } else {
                unknownStart = i + 1;
                break;
            }
        }

        // Fill province from district if still missing
        if (matchedDistrict != null && matchedProvince == null) {
            matchedProvince = matchedDistrict.getProvince();
        }

        // Phase 2: scan unknown tokens for ward (within known district)
        if (matchedDistrict != null && unknownStart > 0) {
            for (int i = 0; i < unknownStart; i++) {
                LegacyWard w = findBestLegacyWard(parts[i], matchedDistrict.getId());
                if (w != null) {
                    matchedWard = w;
                    unknownStart = i;
                    break;
                }
            }
        }

        // Fill ward -> district -> province if needed
        if (matchedWard != null && matchedDistrict == null) {
            matchedDistrict = matchedWard.getDistrict();
            if (matchedProvince == null) {
                matchedProvince = matchedDistrict.getProvince();
            }
        }

        // Build street from remaining unknown tokens
        String street = "";
        if (unknownStart > 0) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < unknownStart; i++) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(parts[i]);
            }
            street = sb.toString();
        }

        ParsedAddress result = new ParsedAddress(
            street,
            matchedWard != null ? matchedWard.getName() : "",
            matchedDistrict != null ? matchedDistrict.getName() : "",
            matchedProvince != null ? matchedProvince.getName() : ""
        );
        System.out.println("[AddressParser] Cross-table identify: street=\"" + result.streetAddress
            + "\", ward=\"" + result.ward + "\", district=\"" + result.district
            + "\", province=\"" + result.province + "\"");
        return result;
    }
}
