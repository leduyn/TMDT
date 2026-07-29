-- Seed common address aliases for frequently used administrative units
-- that users commonly omit the prefix for (e.g. "Bình Dương" instead of "Tỉnh Bình Dương").
-- These complement the auto-generated aliases from AliasSeeder.

-- Province aliases
INSERT INTO address_aliases (alias, canonical_name, entity_type, entity_code)
SELECT 'binh duong', 'Tỉnh Bình Dương', 'PROVINCE', code
FROM legacy_provinces
WHERE name_search = 'tinh binh duong'
  AND NOT EXISTS (
    SELECT 1 FROM address_aliases a
    WHERE a.alias = 'binh duong' AND a.entity_type = 'PROVINCE'
  );

-- District aliases for Dĩ An (Thị xã Dĩ An / Thành phố Dĩ An)
INSERT INTO address_aliases (alias, canonical_name, entity_type, entity_code)
SELECT 'di an', 'Thành phố Dĩ An', 'DISTRICT', code
FROM legacy_districts
WHERE name_search LIKE '%di an%'
  AND NOT EXISTS (
    SELECT 1 FROM address_aliases a
    WHERE a.alias = 'di an' AND a.entity_type = 'DISTRICT'
  );

-- Ward aliases for An Bình
INSERT INTO address_aliases (alias, canonical_name, entity_type, entity_code)
SELECT 'an binh', 'Phường An Bình', 'WARD', code
FROM legacy_wards
WHERE name_search LIKE '%an binh%'
  AND NOT EXISTS (
    SELECT 1 FROM address_aliases a
    WHERE a.alias = 'an binh' AND a.entity_type = 'WARD'
  );

-- Additional common province short-name aliases
INSERT INTO address_aliases (alias, canonical_name, entity_type, entity_code)
SELECT 'binh duong', 'Tỉnh Bình Dương', 'PROVINCE', code
FROM current_provinces
WHERE name_search = 'tinh binh duong'
  AND NOT EXISTS (
    SELECT 1 FROM address_aliases a
    WHERE a.alias = 'binh duong' AND a.entity_type = 'PROVINCE'
      AND a.entity_code = (SELECT cp.code FROM current_provinces cp WHERE cp.name_search = 'tinh binh duong')
  );
