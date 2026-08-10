package com.anhtin.tmdt.backend.modules.region.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.locationtech.jts.geom.*;
import org.locationtech.jts.index.strtree.STRtree;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.util.*;

@Service
public class BoundaryService {

    private static final Logger log = LoggerFactory.getLogger(BoundaryService.class);

    private final GeometryFactory geometryFactory = new GeometryFactory(new PrecisionModel(), 4326);

    private STRtree spatialIndex;
    private List<IndexedFeature> features;
    private boolean loaded = false;

    @Value("${app.osm-sync.boundary-file:vietnam_boundaries.geojson}")
    private String boundaryFilePath;

    @PostConstruct
    public void init() {
        loadBoundaries();
    }

    public synchronized void loadBoundaries() {
        spatialIndex = new STRtree();
        features = new ArrayList<>();
        loaded = false;

        File file = new File(boundaryFilePath);
        if (!file.isAbsolute()) {
            file = new File(System.getProperty("user.dir"), boundaryFilePath);
        }
        if (!file.exists()) {
            log.warn("Boundary GeoJSON file not found: {} (resolved: {})", boundaryFilePath, file.getAbsolutePath());
            return;
        }

        try {
            ObjectMapper mapper = new ObjectMapper();
            JsonNode root = mapper.readTree(file);
            JsonNode featuresNode = root.get("features");
            if (featuresNode == null || !featuresNode.isArray()) {
                log.warn("No features array in GeoJSON");
                return;
            }

            int count = 0;
            for (JsonNode feat : featuresNode) {
                JsonNode geometry = feat.get("geometry");
                JsonNode props = feat.get("properties");
                if (geometry == null || props == null) continue;

                try {
                    Geometry geom = parseGeometry(geometry);
                    if (geom == null || geom.isEmpty()) continue;

                    Map<String, Object> propMap = new HashMap<>();
                    Iterator<String> fieldNames = props.fieldNames();
                    while (fieldNames.hasNext()) {
                        String key = fieldNames.next();
                        JsonNode val = props.get(key);
                        propMap.put(key, val.isTextual() ? val.asText() : val);
                    }

                    IndexedFeature feature = new IndexedFeature(geom, propMap);
                    spatialIndex.insert(geom.getEnvelopeInternal(), feature);
                    features.add(feature);
                    count++;
                } catch (Exception e) {
                    log.debug("Skipping invalid geometry in feature {}", count);
                }
            }

            spatialIndex.build();
            loaded = true;
            log.info("Loaded {} boundary features from {}", count, file.getAbsolutePath());
        } catch (IOException e) {
            log.error("Failed to load boundary GeoJSON: {}", e.getMessage());
        }
    }

    private Geometry parseGeometry(JsonNode node) {
        String type = node.get("type").asText();
        JsonNode coordinates = node.get("coordinates");
        if (coordinates == null) return null;

        return switch (type) {
            case "Polygon" -> parsePolygon(coordinates);
            case "MultiPolygon" -> parseMultiPolygon(coordinates);
            case "Point" -> parsePoint(coordinates);
            case "MultiPoint" -> parseMultiPoint(coordinates);
            case "LineString" -> parseLineString(coordinates);
            case "MultiLineString" -> parseMultiLineString(coordinates);
            default -> {
                log.debug("Unsupported geometry type: {}", type);
                yield null;
            }
        };
    }

    private Coordinate[] parseCoords(JsonNode arr) {
        int len = arr.size();
        Coordinate[] coords = new Coordinate[len];
        for (int i = 0; i < len; i++) {
            JsonNode c = arr.get(i);
            double x = c.get(0).asDouble();
            double y = c.get(1).asDouble();
            coords[i] = new Coordinate(x, y);
        }
        return coords;
    }

    private LinearRing parseRing(JsonNode arr) {
        Coordinate[] coords = parseCoords(arr);
        return geometryFactory.createLinearRing(coords);
    }

    private Polygon parsePolygon(JsonNode coordinates) {
        LinearRing shell = parseRing(coordinates.get(0));
        int holeCount = coordinates.size() - 1;
        LinearRing[] holes = new LinearRing[holeCount];
        for (int i = 0; i < holeCount; i++) {
            holes[i] = parseRing(coordinates.get(i + 1));
        }
        return geometryFactory.createPolygon(shell, holes);
    }

    private MultiPolygon parseMultiPolygon(JsonNode coordinates) {
        int count = coordinates.size();
        Polygon[] polygons = new Polygon[count];
        for (int i = 0; i < count; i++) {
            polygons[i] = parsePolygon(coordinates.get(i));
        }
        return geometryFactory.createMultiPolygon(polygons);
    }

    private Point parsePoint(JsonNode coordinates) {
        return geometryFactory.createPoint(new Coordinate(
            coordinates.get(0).asDouble(), coordinates.get(1).asDouble()));
    }

    private MultiPoint parseMultiPoint(JsonNode coordinates) {
        int count = coordinates.size();
        Point[] points = new Point[count];
        for (int i = 0; i < count; i++) {
            points[i] = parsePoint(coordinates.get(i));
        }
        return geometryFactory.createMultiPoint(points);
    }

    private LineString parseLineString(JsonNode coordinates) {
        return geometryFactory.createLineString(parseCoords(coordinates));
    }

    private MultiLineString parseMultiLineString(JsonNode coordinates) {
        int count = coordinates.size();
        LineString[] lines = new LineString[count];
        for (int i = 0; i < count; i++) {
            lines[i] = parseLineString(coordinates.get(i));
        }
        return geometryFactory.createMultiLineString(lines);
    }

    @SuppressWarnings("unchecked")
    public BoundaryResult lookup(double lon, double lat) {
        if (!loaded) return null;

        Point p = geometryFactory.createPoint(new Coordinate(lon, lat));
        p.setSRID(4326);

        List<IndexedFeature> candidates = spatialIndex.query(p.getEnvelopeInternal());

        IndexedFeature best = null;
        int bestLevel = -1;

        for (IndexedFeature feature : candidates) {
            if (feature.geometry.contains(p)) {
                int level = 0;
                Object levelObj = feature.properties.get("admin_level");
                if (levelObj instanceof Number) {
                    level = ((Number) levelObj).intValue();
                }
                if (level > bestLevel) {
                    bestLevel = level;
                    best = feature;
                }
            }
        }

        if (best == null) return null;

        BoundaryResult result = new BoundaryResult();
        Object provinceCode = best.properties.get("province_code");
        if (provinceCode instanceof Number) {
            result.setProvinceCode(((Number) provinceCode).longValue());
        }
        Object provinceName = best.properties.get("province_name");
        if (provinceName instanceof String) {
            result.setProvinceName((String) provinceName);
        }
        Object districtId = best.properties.get("district_id");
        if (districtId instanceof Number) {
            result.setDistrictId(((Number) districtId).longValue());
        }
        Object districtName = best.properties.get("district_name");
        if (districtName instanceof String) {
            result.setDistrictName((String) districtName);
        }
        return result;
    }

    public boolean isLoaded() {
        return loaded;
    }

    private record IndexedFeature(Geometry geometry, Map<String, Object> properties) {}

    public static class BoundaryResult {
        private Long provinceCode;
        private String provinceName;
        private Long districtId;
        private String districtName;

        public Long getProvinceCode() { return provinceCode; }
        public void setProvinceCode(Long provinceCode) { this.provinceCode = provinceCode; }
        public String getProvinceName() { return provinceName; }
        public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
        public Long getDistrictId() { return districtId; }
        public void setDistrictId(Long districtId) { this.districtId = districtId; }
        public String getDistrictName() { return districtName; }
        public void setDistrictName(String districtName) { this.districtName = districtName; }
    }
}
