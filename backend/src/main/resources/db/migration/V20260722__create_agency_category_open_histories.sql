CREATE TABLE agency_category_open_histories (
    id BIGSERIAL PRIMARY KEY,
    agency_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    action VARCHAR(10) NOT NULL,
    performed_by VARCHAR(20) NOT NULL,
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ach_agency_id ON agency_category_open_histories(agency_id);
CREATE INDEX idx_ach_category_id ON agency_category_open_histories(category_id);
CREATE INDEX idx_ach_action ON agency_category_open_histories(action);

-- Migrate dữ liệu cũ từ agency_opened_categories sang agency_category_selections
INSERT INTO agency_category_selections (agency_id, category_id, source, created_at)
SELECT aoc.agency_id, aoc.category_id, 'OPEN', aoc.opened_at
FROM agency_opened_categories aoc
WHERE NOT EXISTS (
    SELECT 1 FROM agency_category_selections acs
    WHERE acs.agency_id = aoc.agency_id AND acs.category_id = aoc.category_id
);
