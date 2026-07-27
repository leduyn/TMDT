ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_full_address TEXT;
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_ward_name VARCHAR(150);
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_ward_code BIGINT;
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_district_name VARCHAR(150);
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_district_code BIGINT;
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_province_name VARCHAR(150);
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS legacy_province_code BIGINT;
