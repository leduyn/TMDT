CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE osm_address (
    id BIGSERIAL PRIMARY KEY,
    osm_id VARCHAR(50) UNIQUE NOT NULL,
    display_name TEXT,
    housenumber VARCHAR(255),
    street VARCHAR(255),
    ward VARCHAR(255),
    district VARCHAR(255),
    city VARCHAR(255),
    province_code BIGINT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    search_text TEXT,
    tags JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_osm_address_osm_id ON osm_address(osm_id);
CREATE INDEX idx_osm_address_province_code ON osm_address(province_code);
CREATE INDEX idx_osm_address_search_trgm ON osm_address USING GIN(search_text gin_trgm_ops);
CREATE INDEX idx_osm_address_tags ON osm_address USING GIN(tags);
CREATE INDEX idx_osm_address_coords ON osm_address(latitude, longitude);
