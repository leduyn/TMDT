package com.anhtin.tmdt.backend.modules.region.migration;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class SchemaMigrationRunner {

    @Autowired
    private JdbcTemplate jdbc;

    @EventListener(ApplicationReadyEvent.class)
    @Order(0)
    public void migrate() {
        try {
            jdbc.execute("ALTER TABLE current_wards ADD COLUMN province_id BIGINT");
            System.out.println("--- Running schema migration: add province_id to current_wards ---");

            // Try to migrate data from current_districts (may not exist on fresh DB)
            try {
                jdbc.execute("""
                    UPDATE current_wards cw
                    SET province_id = cd.province_id
                    FROM current_districts cd
                    WHERE cw.district_id = cd.id
                """);
            } catch (Exception ignored) {}

            // Set NOT NULL (only if all rows have a value)
            try {
                jdbc.execute("ALTER TABLE current_wards ALTER COLUMN province_id SET NOT NULL");
            } catch (Exception ex) {
                System.err.println("--- WARNING: Some wards have no province_id, setting temporary default ---");
                jdbc.execute("""
                    UPDATE current_wards SET province_id = (
                        SELECT id FROM current_provinces LIMIT 1
                    ) WHERE province_id IS NULL
                """);
                jdbc.execute("ALTER TABLE current_wards ALTER COLUMN province_id SET NOT NULL");
            }

            // Add FK constraint
            jdbc.execute("ALTER TABLE current_wards ADD CONSTRAINT fk_current_wards_province FOREIGN KEY (province_id) REFERENCES current_provinces(id)");

            // Drop old FK and index (if exist)
            try { jdbc.execute("ALTER TABLE current_wards DROP CONSTRAINT IF EXISTS fk_current_wards_district"); } catch (Exception ignored) {}
            try { jdbc.execute("DROP INDEX IF EXISTS idx_curr_ward_district_id"); } catch (Exception ignored) {}

            // Drop old tables (if exist)
            try { jdbc.execute("DROP TABLE IF EXISTS district_mappings CASCADE"); } catch (Exception ignored) {}
            try { jdbc.execute("DROP TABLE IF EXISTS current_districts CASCADE"); } catch (Exception ignored) {}

            System.out.println("--- Schema migration completed ---");
        } catch (Exception e) {
            if (e.getMessage() != null && e.getMessage().contains("already exists")) {
                // Column already exists, migration already done
            } else {
                System.err.println("--- Schema migration error: " + e.getMessage() + " ---");
            }
        }
    }
}
