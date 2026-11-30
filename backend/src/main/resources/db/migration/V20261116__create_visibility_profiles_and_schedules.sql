-- Visibility Profiles (Audience Presets) and Scheduled Visibility Update Vouchers

CREATE TABLE IF NOT EXISTS product_visibility_profiles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    channel VARCHAR(10) NOT NULL DEFAULT 'ALL',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    customer_channels VARCHAR(50),
    rank_levels VARCHAR(500),
    customer_group_ids VARCHAR(500),
    business_region_ids VARCHAR(500),
    legacy_province_codes VARCHAR(1000),
    current_province_codes VARCHAR(1000),
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_visibility_profile_agencies (
    profile_id BIGINT NOT NULL REFERENCES product_visibility_profiles(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL,
    PRIMARY KEY (profile_id, agency_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_profile_customers (
    profile_id BIGINT NOT NULL REFERENCES product_visibility_profiles(id) ON DELETE CASCADE,
    customer_id BIGINT NOT NULL,
    PRIMARY KEY (profile_id, customer_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_profile_items (
    id BIGSERIAL PRIMARY KEY,
    profile_id BIGINT NOT NULL REFERENCES product_visibility_profiles(id) ON DELETE CASCADE,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    action VARCHAR(10) NOT NULL,
    effective_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_schedule_id BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_pv_profile_item UNIQUE (profile_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_schedules (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    note TEXT,
    profile_id BIGINT NOT NULL REFERENCES product_visibility_profiles(id) ON DELETE CASCADE,
    scheduled_at TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    executed_at TIMESTAMP,
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_visibility_schedule_items (
    id BIGSERIAL PRIMARY KEY,
    schedule_id BIGINT NOT NULL REFERENCES product_visibility_schedules(id) ON DELETE CASCADE,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    action VARCHAR(10) NOT NULL,
    note VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_pvp_active ON product_visibility_profiles (active);
CREATE INDEX IF NOT EXISTS idx_pvpi_profile ON product_visibility_profile_items (profile_id, target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_pvs_status_sched ON product_visibility_schedules (status, scheduled_at);

