package com.anhtin.tmdt.backend.modules.region.engine;

import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

@Component
public class AddressNormalizer {

    private static final Pattern DIACRITICS = Pattern.compile("\\p{InCombiningDiacriticalMarks}+");

    public String removeDiacritics(String input) {
        if (input == null) return null;
        String temp = java.text.Normalizer.normalize(input, java.text.Normalizer.Form.NFD);
        String out = DIACRITICS.matcher(temp).replaceAll("");
        return out.replace("đ", "d")
                  .replace("Đ", "D")
                  .replaceAll("\u0300|\u0301|\u0303|\u0309|\u0323", "")
                  .replaceAll("\u02C6|\u0306|\u031B", "");
    }

    public String normalize(String input) {
        if (input == null) return null;
        String text = input.trim();

        // 1. Normalize common city abbreviations with comma/dot variations
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*HCM\\b", "Thành phố Hồ Chí Minh");
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*Hồ Chí Minh\\b", "Thành phố Hồ Chí Minh");
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*Hà Nội\\b", "Thành phố Hà Nội");
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*Đà Nẵng\\b", "Thành phố Đà Nẵng");
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*Cần Thơ\\b", "Thành phố Cần Thơ");
        text = text.replaceAll("(?i)(?U)\\bTP\\s*[,.]?\\s*Hải Phòng\\b", "Thành phố Hải Phòng");

        // 2. Safely replace prefixes with dots (e.g. "P.", "Q.", "TP.", "TX.", "TT.", "H.", "X.", "T.")
        text = text.replaceAll("(?i)(?U)\\bTP\\.\\s*", "Thành phố ");
        text = text.replaceAll("(?i)(?U)\\bTX\\.\\s*", "Thị xã ");
        text = text.replaceAll("(?i)(?U)\\bTT\\.\\s*", "Thị trấn ");
        text = text.replaceAll("(?i)(?U)\\bQ\\.\\s*", "Quận ");
        text = text.replaceAll("(?i)(?U)\\bP\\.\\s*", "Phường ");
        text = text.replaceAll("(?i)(?U)\\bH\\.\\s*", "Huyện ");
        text = text.replaceAll("(?i)(?U)\\bX\\.\\s*", "Xã ");
        text = text.replaceAll("(?i)(?U)\\bT\\.\\s*", "Tỉnh ");

        // 3. Handle prefixes with numbers (e.g., "P7", "P.7", "Q1", "Q.1")
        text = text.replaceAll("(?i)(?U)\\bP\\.?\\s*(\\d+)\\b", "Phường $1");
        text = text.replaceAll("(?i)(?U)\\bQ\\.?\\s*(\\d+)\\b", "Quận $1");

        // 4. Handle standalone multi-letter prefixes (TP, TX, TT) followed by uppercase/Vietnamese words
        text = text.replaceAll("(?i)(?U)\\bTP\\s+(?=[A-ZĐàáảãạăắằẳẵặânấầnẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ])", "Thành phố ");
        text = text.replaceAll("(?i)(?U)\\bTX\\s+(?=[A-ZĐàáảãạăắằẳẵặânấầnẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ])", "Thị xã ");

        // Clean duplicate spaces
        text = text.replaceAll("\\s+", " ");

        return text.trim();
    }

    public String normalizeForSearch(String input) {
        if (input == null) return null;
        return removeDiacritics(normalize(input)).toLowerCase();
    }
}


