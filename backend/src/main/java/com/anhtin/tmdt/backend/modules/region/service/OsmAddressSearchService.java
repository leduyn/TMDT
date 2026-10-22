package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.dto.OsmSuggestionDTO;
import com.anhtin.tmdt.backend.modules.region.entity.OsmAddress;
import com.anhtin.tmdt.backend.modules.region.engine.AddressNormalizer;
import com.anhtin.tmdt.backend.modules.region.repository.OsmAddressRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@SuppressWarnings("null")
public class OsmAddressSearchService {

    private static final double EARTH_RADIUS_KM = 6371;
    private static final int MIN_QUERY_LENGTH = 2;

    @Autowired
    private OsmAddressRepository osmAddressRepository;

    @Autowired
    private AddressNormalizer normalizer;

    public Page<OsmSuggestionDTO> searchByText(String query, Long provinceCode, Pageable pageable) {
        String normalized = normalizeQuery(query);
        if (normalized == null || normalized.length() < MIN_QUERY_LENGTH) {
            return Page.empty();
        }
        Page<OsmAddress> result = osmAddressRepository.searchByTrigram(normalized, provinceCode, pageable);
        return result.map(this::mapToDTO);
    }

    public Page<OsmSuggestionDTO> searchByTextAndLocation(String query, Long provinceCode,
                                                        Double lat, Double lon, Double radiusKm,
                                                        Pageable pageable) {
        String normalized = normalizeQuery(query);
        if (normalized == null || normalized.length() < MIN_QUERY_LENGTH) {
            return searchByLocation(lat, lon, radiusKm, provinceCode, pageable);
        }
        if (lat == null || lon == null || radiusKm == null || radiusKm <= 0) {
            return searchByText(query, provinceCode, pageable);
        }

        double[] bbox = computeBoundingBox(lat, lon, radiusKm);
        Page<OsmAddress> result = osmAddressRepository.searchByTrigramWithBbox(
                normalized, provinceCode, bbox[0], bbox[1], bbox[2], bbox[3], pageable);

        List<OsmSuggestionDTO> dtos = result.getContent().stream()
                .map(this::mapToDTO)
                .filter(dto -> {
                    if (dto.getLatitude() == null || dto.getLongitude() == null) return false;
                    double d = haversine(lat, lon, dto.getLatitude(), dto.getLongitude());
                    return d <= radiusKm;
                })
                .sorted(Comparator.comparingDouble(d -> {
                    if (d.getLatitude() == null || d.getLongitude() == null) return Double.MAX_VALUE;
                    return haversine(lat, lon, d.getLatitude(), d.getLongitude());
                }))
                .collect(Collectors.toList());

        return new PageImpl<>(dtos, pageable, result.getTotalElements());
    }

    public Page<OsmSuggestionDTO> searchByLocation(Double lat, Double lon, Double radiusKm,
                                                 Long provinceCode, Pageable pageable) {
        if (lat == null || lon == null || radiusKm == null || radiusKm <= 0) {
            return Page.empty();
        }
        Page<OsmAddress> result = osmAddressRepository.searchByLocation(lat, lon, radiusKm, provinceCode, pageable);
        return result.map(this::mapToDTO);
    }

    private String normalizeQuery(String query) {
        if (query == null || query.trim().isEmpty()) return null;
        return normalizer.removeDiacritics(query.trim()).toLowerCase();
    }

    private double[] computeBoundingBox(double lat, double lon, double radiusKm) {
        double latRad = Math.toRadians(lat);
        double lonRad = Math.toRadians(lon);
        double angularRadius = radiusKm / EARTH_RADIUS_KM;

        double minLat = Math.toDegrees(latRad - angularRadius);
        double maxLat = Math.toDegrees(latRad + angularRadius);
        double minLon = Math.toDegrees(lonRad - angularRadius / Math.cos(latRad));
        double maxLon = Math.toDegrees(lonRad + angularRadius / Math.cos(latRad));

        return new double[]{minLat, maxLat, minLon, maxLon};
    }

    static double haversine(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                   Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                   Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    private OsmSuggestionDTO mapToDTO(OsmAddress a) {
        OsmSuggestionDTO dto = new OsmSuggestionDTO();
        dto.setId(a.getId());
        dto.setOsmId(a.getOsmId());
        dto.setDisplayName(a.getDisplayName());
        dto.setHousenumber(a.getHousenumber());
        dto.setStreet(a.getStreet());
        dto.setWard(a.getWard());
        dto.setDistrict(a.getDistrict());
        dto.setCity(a.getCity());
        dto.setProvinceCode(a.getProvinceCode());
        dto.setLatitude(a.getLatitude());
        dto.setLongitude(a.getLongitude());
        return dto;
    }
}
