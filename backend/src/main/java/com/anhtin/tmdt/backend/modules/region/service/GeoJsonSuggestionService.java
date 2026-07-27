package com.anhtin.tmdt.backend.modules.region.service;

import com.anhtin.tmdt.backend.modules.region.dto.GeoJsonSuggestionDTO;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class GeoJsonSuggestionService {

    private static final Logger log = LoggerFactory.getLogger(GeoJsonSuggestionService.class);

    @Value("${app.geojson.file:export.geojson}")
    private String geojsonFilePath;

    private final List<GeoJsonEntry> entries = new CopyOnWriteArrayList<>();
    private final ObjectMapper mapper = new ObjectMapper();
    private boolean loaded = false;

    private static class GeoJsonEntry {
        final String fullAddress;
        final String streetAddress;
        final String city;
        final String name;
        final Double latitude;
        final Double longitude;
        final String searchText;

        GeoJsonEntry(String fullAddress, String streetAddress, String city, String name, Double latitude, Double longitude) {
            this.fullAddress = fullAddress;
            this.streetAddress = streetAddress;
            this.city = city;
            this.name = name;
            this.latitude = latitude;
            this.longitude = longitude;
            this.searchText = (fullAddress + " " + (name != null ? name : "")).toLowerCase();
        }
    }

    @PostConstruct
    public void init() {
        try {
            File file = new File(geojsonFilePath);
            if (!file.exists()) {
                log.warn("GeoJSON file not found at: {}", file.getAbsolutePath());
                return;
            }

            JsonNode root = mapper.readTree(file);
            JsonNode features = root.get("features");
            if (features == null || !features.isArray()) {
                log.warn("No features array in GeoJSON file");
                return;
            }

            int count = 0;
            for (JsonNode feature : features) {
                JsonNode props = feature.get("properties");
                if (props == null) continue;

                String housenumber = getString(props, "addr:housenumber");
                String street = getString(props, "addr:street");
                String city = getString(props, "addr:city");
                String name = getString(props, "name");

                if (housenumber == null && street == null && name == null) continue;

                String streetAddress = null;
                if (housenumber != null && street != null) {
                    streetAddress = housenumber + " " + street;
                } else if (housenumber != null) {
                    streetAddress = housenumber;
                } else if (street != null) {
                    streetAddress = street;
                }

                // Build full address
                StringBuilder fullAddr = new StringBuilder();
                if (name != null) fullAddr.append(name);
                if (streetAddress != null) {
                    if (fullAddr.length() > 0) fullAddr.append(", ");
                    fullAddr.append(streetAddress);
                }
                if (city != null) {
                    if (fullAddr.length() > 0) fullAddr.append(", ");
                    fullAddr.append(city);
                }

                if (fullAddr.length() == 0) continue;

                // Compute centroid from geometry
                double[] centroid = computeCentroid(feature.get("geometry"));

                entries.add(new GeoJsonEntry(
                    fullAddr.toString(),
                    streetAddress,
                    city,
                    name,
                    centroid != null ? centroid[0] : null,
                    centroid != null ? centroid[1] : null
                ));
                count++;
            }

            loaded = true;
            log.info("Loaded {} entries from GeoJSON: {}", count, file.getAbsolutePath());
        } catch (IOException e) {
            log.error("Failed to load GeoJSON file: {}", e.getMessage());
        }
    }

    public List<GeoJsonSuggestionDTO> suggest(String query, int limit) {
        if (!loaded || query == null || query.trim().isEmpty()) return List.of();

        String normalizedQuery = query.toLowerCase().trim();
        List<GeoJsonSuggestionDTO> results = new ArrayList<>();

        for (GeoJsonEntry entry : entries) {
            if (entry.searchText.contains(normalizedQuery)) {
                results.add(new GeoJsonSuggestionDTO(
                    entry.fullAddress, entry.streetAddress, entry.city,
                    entry.name, entry.latitude, entry.longitude
                ));
                if (results.size() >= limit) break;
            }
        }

        return results;
    }

    public boolean isLoaded() { return loaded; }

    private String getString(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return (value != null && !value.isNull()) ? value.asText().trim() : null;
    }

    private double[] computeCentroid(JsonNode geometry) {
        if (geometry == null) return null;
        String type = getString(geometry, "type");
        JsonNode coords = geometry.get("coordinates");
        if (coords == null) return null;

        try {
            switch (type != null ? type : "") {
                case "Point":
                    return new double[]{coords.get(1).asDouble(), coords.get(0).asDouble()}; // lat, lon
                case "Polygon": {
                    JsonNode ring = coords.get(0);
                    if (ring == null || !ring.isArray()) return null;
                    double sumLat = 0, sumLon = 0;
                    int n = ring.size();
                    for (int i = 0; i < n; i++) {
                        sumLon += ring.get(i).get(0).asDouble();
                        sumLat += ring.get(i).get(1).asDouble();
                    }
                    return new double[]{sumLat / n, sumLon / n};
                }
                case "MultiPolygon": {
                    double sumLat = 0, sumLon = 0;
                    int total = 0;
                    for (JsonNode polygon : coords) {
                        JsonNode ring = polygon.get(0);
                        if (ring == null || !ring.isArray()) continue;
                        for (JsonNode pt : ring) {
                            sumLon += pt.get(0).asDouble();
                            sumLat += pt.get(1).asDouble();
                            total++;
                        }
                    }
                    return total > 0 ? new double[]{sumLat / total, sumLon / total} : null;
                }
                default:
                    return null;
            }
        } catch (Exception e) {
            return null;
        }
    }
}
