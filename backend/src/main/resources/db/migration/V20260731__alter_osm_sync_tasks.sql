ALTER TABLE osm_sync_tasks
  ADD COLUMN IF NOT EXISTS district_code  BIGINT,
  ADD COLUMN IF NOT EXISTS district_name  VARCHAR(255),
  ADD COLUMN IF NOT EXISTS synced_count   INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS task_order     INTEGER DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_osm_sync_district
  ON osm_sync_tasks(province_code, district_code);
