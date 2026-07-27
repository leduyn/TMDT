package com.anhtin.tmdt.backend.modules.region.engine;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AddressParser {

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

        // 2. Identify District & Ward from remaining rightmost tokens (remEnd down to 0)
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

            // Fallback heuristics if token does not have explicit prefix like "Phường" or "Quận"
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
                // Token is neither explicit district nor explicit ward, and we already identified ward/district.
                // Stop parsing so remaining tokens belong to streetAddress.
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

        return new ParsedAddress(streetAddress, ward, district, province);
    }
}

