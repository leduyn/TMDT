package com.anhtin.tmdt.backend.modules.common.service;

import com.anhtin.tmdt.backend.modules.common.dto.TaxLookupResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class TaxLookupService {

    private static final Logger log = LoggerFactory.getLogger(TaxLookupService.class);
    private static final String VIETQR_BUSINESS_API = "https://api.vietqr.io/v2/business/";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    // In-memory cache for tax lookups (TTL 1 hour)
    private static final class CacheItem {
        final TaxLookupResponse response;
        final long expiresAt;
        CacheItem(TaxLookupResponse response, long expiresAt) {
            this.response = response;
            this.expiresAt = expiresAt;
        }
    }
    private final Map<String, CacheItem> cache = new ConcurrentHashMap<>();

    public TaxLookupResponse lookup(String rawTaxCode) {
        if (rawTaxCode == null || rawTaxCode.trim().isEmpty()) {
            return TaxLookupResponse.builder()
                    .valid(false)
                    .message("Mã số thuế không được để trống")
                    .build();
        }

        String taxCode = rawTaxCode.trim().replaceAll("\\s+", "");

        // Check cache
        CacheItem cached = cache.get(taxCode);
        if (cached != null && cached.expiresAt > System.currentTimeMillis()) {
            return cached.response;
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(VIETQR_BUSINESS_API + taxCode))
                    .timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200 && response.body() != null) {
                JsonNode root = objectMapper.readTree(response.body());
                String code = root.path("code").asText("");

                if ("00".equals(code) && root.hasNonNull("data")) {
                    JsonNode data = root.path("data");
                    String id = data.path("id").asText(taxCode);
                    String name = data.path("name").asText("");
                    String shortName = data.path("shortName").asText("");
                    String address = data.path("address").asText("");
                    String status = data.path("status").asText("");

                    TaxLookupResponse result = TaxLookupResponse.builder()
                            .taxCode(id)
                            .companyName(name)
                            .shortName(shortName)
                            .address(address)
                            .status(status)
                            .valid(true)
                            .message("Tra cứu thông tin doanh nghiệp thành công")
                            .build();

                    parseAddressDetails(result, address);

                    // Cache for 1 hour
                    cache.put(taxCode, new CacheItem(result, System.currentTimeMillis() + 3600_000));
                    return result;
                } else {
                    String desc = root.path("desc").asText("Không tìm thấy thông tin doanh nghiệp với mã số thuế này");
                    TaxLookupResponse notFound = TaxLookupResponse.builder()
                            .taxCode(taxCode)
                            .valid(false)
                            .message(desc)
                            .build();
                    return notFound;
                }
            } else {
                return TaxLookupResponse.builder()
                        .taxCode(taxCode)
                        .valid(false)
                        .message("Không thể kết nối đến hệ thống tra cứu thuế (Mã phản hồi: " + response.statusCode() + ")")
                        .build();
            }
        } catch (Exception e) {
            log.error("Lỗi tra cứu mã số thuế {}: {}", taxCode, e.getMessage());
            return TaxLookupResponse.builder()
                    .taxCode(taxCode)
                    .valid(false)
                    .message("Lỗi kết nối cổng thông tin thuế: " + e.getMessage())
                    .build();
        }
    }

    private void parseAddressDetails(TaxLookupResponse result, String address) {
        if (address == null || address.trim().isEmpty()) return;

        String[] parts = address.split(",");
        for (int i = 0; i < parts.length; i++) {
            parts[i] = parts[i].trim();
        }

        if (parts.length == 0) return;

        // 1. Tỉnh/Thành phố is always the last part
        String provRaw = parts[parts.length - 1];
        result.setProvinceName(cleanLocationPrefix(provRaw));

        // 2. Identify Ward (Phường/Xã/Thị trấn)
        int wardIndex = -1;
        for (int i = parts.length - 2; i >= 0; i--) {
            String p = parts[i];
            if (p.matches("(?i).*(phường|xã|thị trấn|p\\.|x\\.).*")) {
                wardIndex = i;
                break;
            }
        }

        if (wardIndex != -1) {
            result.setWardName(cleanLocationPrefix(parts[wardIndex]));
            // Detail address is everything before wardIndex
            if (wardIndex > 0) {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < wardIndex; i++) {
                    if (sb.length() > 0) sb.append(", ");
                    sb.append(parts[i]);
                }
                result.setAddressDetail(sb.toString());
            } else {
                result.setAddressDetail("");
            }
        } else {
            // Fallback: [detail, ward, province]
            if (parts.length >= 3) {
                result.setWardName(cleanLocationPrefix(parts[parts.length - 2]));
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < parts.length - 2; i++) {
                    if (sb.length() > 0) sb.append(", ");
                    sb.append(parts[i]);
                }
                result.setAddressDetail(sb.toString());
            } else if (parts.length == 2) {
                result.setAddressDetail(parts[0]);
            } else {
                result.setAddressDetail(parts[0]);
            }
        }
    }

    private String cleanLocationPrefix(String name) {
        if (name == null) return "";
        return name.replaceAll("^(Tỉnh|Thành phố|TP|Quận|Huyện|Thị xã|Phường|Xã|Thị trấn|P\\.|X\\.|Q\\.|H\\.)\\s+", "").trim();
    }
}
