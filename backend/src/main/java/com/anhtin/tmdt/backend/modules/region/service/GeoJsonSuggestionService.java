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
    private int featureCount = 0;
    private String resolvedPath = "";
    private String loadError = "";

    private static class GeoJsonEntry {
        final String fullAddress;
        final String streetAddress;
        final String city;
        final String name;
        final Double latitude;
        final Double longitude;
        final String searchText;
        final String housenumber;
        final String street;
        final String subdistrict;
        final String district;
        final String province;
        final String structuredAddress;

        GeoJsonEntry(String fullAddress, String streetAddress, String city, String name,
                Double latitude, Double longitude,
                String housenumber, String street, String subdistrict, String district, String province,
                String structuredAddress) {
            this.fullAddress = fullAddress;
            this.streetAddress = streetAddress;
            this.city = city;
            this.name = name;
            this.latitude = latitude;
            this.longitude = longitude;
            this.housenumber = housenumber;
            this.street = street;
            this.subdistrict = subdistrict;
            this.district = district;
            this.province = province;
            this.structuredAddress = structuredAddress;
            this.searchText = (fullAddress + " " + (name != null ? name : "")).toLowerCase();
        }
    }

    @PostConstruct
    public void init() {
        loadFromGeoJson();
    }

    private synchronized void loadFromGeoJson() {
        // Try multiple paths
        String[] candidates = {
                geojsonFilePath,
                "backend/" + geojsonFilePath,
                "../" + geojsonFilePath,
                "./" + geojsonFilePath,
        };

        File file = null;
        for (String candidate : candidates) {
            File f = new File(candidate);
            log.info("Trying GeoJSON path: {} -> absolute: {}", candidate, f.getAbsolutePath());
            if (f.exists()) {
                file = f;
                resolvedPath = f.getAbsolutePath();
                break;
            }
        }

        // Also try resolving from user.dir + backend/
        if (file == null) {
            String userDir = System.getProperty("user.dir");
            if (userDir != null) {
                File f = new File(userDir, geojsonFilePath);
                log.info("Trying user.dir path: {}", f.getAbsolutePath());
                if (f.exists()) {
                    file = f;
                    resolvedPath = f.getAbsolutePath();
                } else {
                    File f2 = new File(userDir, "backend/" + geojsonFilePath);
                    log.info("Trying user.dir/backend path: {}", f2.getAbsolutePath());
                    if (f2.exists()) {
                        file = f2;
                        resolvedPath = f2.getAbsolutePath();
                    }
                }
            }
        }

        if (file == null) {
            loadError = "GeoJSON file not found at any candidate path. Tried: " + String.join(", ", candidates)
                    + " and user.dir/";
            log.warn(loadError);
            return;
        }

        try {
            log.info("Loading GeoJSON from: {} (size: {} bytes)", resolvedPath, file.length());

            JsonNode root = mapper.readTree(file);
            JsonNode features = root.get("features");
            if (features == null || !features.isArray()) {
                loadError = "No features array in GeoJSON file";
                log.warn(loadError);
                return;
            }

            log.info("GeoJSON has {} features total, starting parse...", features.size());

            int count = 0;
            int skippedNoProps = 0;
            int skippedNoAddress = 0;

            for (JsonNode feature : features) {
                JsonNode props = feature.get("properties");
                if (props == null) {
                    skippedNoProps++;
                    continue;
                }

                String housenumber = getString(props, "addr:housenumber");
                String street = getString(props, "addr:street");
                String subdistrict = getString(props, "addr:subdistrict");
                String district = getString(props, "addr:district");
                String province = getString(props, "addr:province");
                String city = getString(props, "addr:city");
                String name = getString(props, "name");

                if (housenumber == null && street == null && name == null) {
                    skippedNoAddress++;
                    continue;
                }

                String streetAddress = null;
                if (housenumber != null && street != null) {
                    streetAddress = housenumber + " " + street;
                } else if (housenumber != null) {
                    streetAddress = housenumber;
                } else if (street != null) {
                    streetAddress = street;
                }

                // Build display full address (name + street + city)
                StringBuilder fullAddr = new StringBuilder();
                if (name != null)
                    fullAddr.append(name);
                if (streetAddress != null) {
                    if (fullAddr.length() > 0)
                        fullAddr.append(", ");
                    fullAddr.append(streetAddress);
                }
                if (city != null) {
                    if (fullAddr.length() > 0)
                        fullAddr.append(", ");
                    fullAddr.append(city);
                }

                if (fullAddr.length() == 0)
                    continue;

                // Build structured address: housenumber, street, subdistrict, district,
                // province
                StringBuilder structAddr = new StringBuilder();
                if (housenumber != null)
                    structAddr.append(housenumber);
                if (street != null) {
                    if (structAddr.length() > 0)
                        structAddr.append(" ");
                    structAddr.append(street);
                }
                if (subdistrict != null) {
                    if (structAddr.length() > 0)
                        structAddr.append(", ");
                    structAddr.append(subdistrict);
                }
                if (district != null) {
                    if (structAddr.length() > 0)
                        structAddr.append(", ");
                    structAddr.append(district);
                }
                String provinceVal = province != null ? province : city;
                if (provinceVal != null) {
                    if (structAddr.length() > 0)
                        structAddr.append(", ");
                    structAddr.append(provinceVal);
                }
                String structuredAddress = structAddr.length() > 0 ? structAddr.toString() : fullAddr.toString();

                // Compute centroid from geometry
                double[] centroid = computeCentroid(feature.get("geometry"));

                entries.add(new GeoJsonEntry(
                        fullAddr.toString(),
                        streetAddress,
                        city,
                        name,
                        centroid != null ? centroid[0] : null,
                        centroid != null ? centroid[1] : null,
                        housenumber, street, subdistrict, district,
                        provinceVal != null ? provinceVal : "",
                        structuredAddress));
                count++;
            }

            featureCount = count;
            loaded = true;
            log.info(
                    "Loaded {} entries from GeoJSON (total features: {}, skipped no props: {}, skipped no address: {})",
                    count, features.size(), skippedNoProps, skippedNoAddress);
        } catch (IOException | RuntimeException e) {
            loadError = "Failed to load GeoJSON: " + e.getClass().getSimpleName() + ": " + e.getMessage();
            log.error(loadError, e);
        }
    }

    public List<GeoJsonSuggestionDTO> suggest(String query, int limit) {
        if (!loaded || query == null || query.trim().isEmpty())
            return List.of();

        String normalizedQuery = query.toLowerCase().trim();
        List<GeoJsonSuggestionDTO> results = new ArrayList<>();

        for (GeoJsonEntry entry : entries) {
            if (entry.searchText.contains(normalizedQuery)) {
                results.add(new GeoJsonSuggestionDTO(
                        entry.fullAddress, entry.streetAddress, entry.city,
                        entry.name, entry.latitude, entry.longitude,
                        entry.housenumber, entry.street, entry.subdistrict, entry.district, entry.structuredAddress));
                if (results.size() >= limit)
                    break;
            }
        }

        return results;
    }

    public Map<String, Object> getStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("loaded", loaded);
        status.put("featureCount", featureCount);
        status.put("resolvedPath", resolvedPath);
        status.put("configuredPath", geojsonFilePath);
        status.put("userDir", System.getProperty("user.dir"));
        status.put("loadError", loadError);
        if (loaded && !entries.isEmpty()) {
            status.put("sampleEntry", entries.get(0).fullAddress);
        }
        return status;
    }

    public boolean isLoaded() {
        return loaded;
    }

    private String getString(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return (value != null && !value.isNull()) ? value.asText().trim() : null;
    }

    private double[] computeCentroid(JsonNode geometry) {
        if (geometry == null)
            return null;
        String type = getString(geometry, "type");
        JsonNode coords = geometry.get("coordinates");
        if (coords == null)
            return null;

        try {
            switch (type != null ? type : "") {
                case "Point":
                    return new double[] { coords.get(1).asDouble(), coords.get(0).asDouble() }; // lat, lon
                case "Polygon": {
                    JsonNode ring = coords.get(0);
                    if (ring == null || !ring.isArray())
                        return null;
                    double sumLat = 0, sumLon = 0;
                    int n = ring.size();
                    for (int i = 0; i < n; i++) {
                        sumLon += ring.get(i).get(0).asDouble();
                        sumLat += ring.get(i).get(1).asDouble();
                    }
                    return new double[] { sumLat / n, sumLon / n };
                }
                case "MultiPolygon": {
                    double sumLat = 0, sumLon = 0;
                    int total = 0;
                    for (JsonNode polygon : coords) {
                        JsonNode ring = polygon.get(0);
                        if (ring == null || !ring.isArray())
                            continue;
                        for (JsonNode pt : ring) {
                            sumLon += pt.get(0).asDouble();
                            sumLat += pt.get(1).asDouble();
                            total++;
                        }
                    }
                    return total > 0 ? new double[] { sumLat / total, sumLon / total } : null;
                }
                default:
                    return null;
            }
        } catch (Exception e) {
            return null;
        }
    }
}
