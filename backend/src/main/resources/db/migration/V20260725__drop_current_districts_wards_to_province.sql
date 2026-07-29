-- Convert current_wards from district-based to province-based (post-01/07/2025)
-- After July 1, 2025, Vietnam abolished districts. Wards belong directly to provinces.

-- 1. Add province_id column to current_wards
ALTER TABLE current_wards ADD COLUMN IF NOT EXISTS province_id BIGINT;

-- 2. Migrate data: set province_id from the ward's district → province relationship
UPDATE current_wards cw
SET province_id = cd.province_id
FROM current_districts cd
WHERE cw.district_id = cd.id
  AND cw.province_id IS NULL;

-- 3. Make province_id NOT NULL after data migration
ALTER TABLE current_wards ALTER COLUMN province_id SET NOT NULL;

-- 4. Add FK and index for province_id
ALTER TABLE current_wards ADD CONSTRAINT fk_current_wards_province
    FOREIGN KEY (province_id) REFERENCES current_provinces(id);
CREATE INDEX IF NOT EXISTS idx_curr_ward_province_id ON current_wards(province_id);

-- 5. Drop old FK and index on district_id
ALTER TABLE current_wards DROP CONSTRAINT IF EXISTS fk_current_wards_district;
DROP INDEX IF EXISTS idx_curr_ward_district_id;

-- 6. Drop district_mappings table (depends on current_districts)
DROP TABLE IF EXISTS district_mappings CASCADE;

-- 7. Drop current_districts table
DROP TABLE IF EXISTS current_districts CASCADE;
