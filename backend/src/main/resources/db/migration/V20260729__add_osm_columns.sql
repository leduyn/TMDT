CREATE EXTENSION IF NOT EXISTS pg_trgm;

ALTER TABLE addresses ADD COLUMN IF NOT EXISTS osm_id VARCHAR(50) UNIQUE;
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS tags JSONB;

CREATE INDEX IF NOT EXISTS idx_addresses_osm_id ON addresses(osm_id);
CREATE INDEX IF NOT EXISTS idx_addresses_tags ON addresses USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_addresses_search_trgm ON addresses USING GIN(search_text gin_trgm_ops);
