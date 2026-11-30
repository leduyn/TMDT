-- Banner management & audience targeting tables

CREATE TABLE IF NOT EXISTS banners (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(500),
    description TEXT,
    image_url VARCHAR(1000) NOT NULL,
    mobile_image_url VARCHAR(1000),
    cta_label VARCHAR(100),
    action_type VARCHAR(30) NOT NULL DEFAULT 'NONE',
    action_target VARCHAR(500),
    placement_type VARCHAR(40) NOT NULL DEFAULT 'HOME',
    slot_code VARCHAR(60),
    page_key VARCHAR(120),
    context_target_id VARCHAR(100),
    display_mode VARCHAR(30) NOT NULL DEFAULT 'CAROUSEL',
    size_mode VARCHAR(30) NOT NULL DEFAULT 'DEFAULT',
    banner_width INTEGER,
    banner_height INTEGER,
    aspect_ratio VARCHAR(30),
    width_percent INTEGER,
    platform VARCHAR(20) NOT NULL DEFAULT 'MOBILE',
    priority INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    frequency_type VARCHAR(30) NOT NULL DEFAULT 'ALWAYS',
    cooldown_hours INTEGER,
    max_impressions_per_user INTEGER,
    delay_seconds INTEGER DEFAULT 0,
    dismissible BOOLEAN NOT NULL DEFAULT TRUE,
    audience_mode VARCHAR(30) NOT NULL DEFAULT 'ALL',
    condition_match_mode VARCHAR(10) NOT NULL DEFAULT 'ALL',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS banner_audience_rules (
    id BIGSERIAL PRIMARY KEY,
    banner_id BIGINT NOT NULL UNIQUE REFERENCES banners(id) ON DELETE CASCADE,
    roles VARCHAR(500),
    agency_types VARCHAR(200),
    rank_levels VARCHAR(500),
    customer_group_ids VARCHAR(500),
    provinces VARCHAR(1000),
    agency_statuses VARCHAR(300),
    customer_statuses VARCHAR(300),
    has_hmn BOOLEAN,
    min_hmn_amount DOUBLE PRECISION,
    included_user_ids VARCHAR(1000),
    excluded_user_ids VARCHAR(1000),
    included_agency_ids VARCHAR(1000),
    excluded_agency_ids VARCHAR(1000)
);

CREATE TABLE IF NOT EXISTS banner_user_logs (
    id BIGSERIAL PRIMARY KEY,
    banner_id BIGINT NOT NULL,
    principal_type VARCHAR(30) NOT NULL,
    principal_id BIGINT,
    device_id VARCHAR(120),
    last_session_id VARCHAR(120),
    impression_count INTEGER NOT NULL DEFAULT 0,
    click_count INTEGER NOT NULL DEFAULT 0,
    dismiss_count INTEGER NOT NULL DEFAULT 0,
    first_shown_at TIMESTAMP,
    last_shown_at TIMESTAMP,
    last_clicked_at TIMESTAMP,
    last_dismissed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_banner_log_principal ON banner_user_logs (banner_id, principal_type, principal_id);
CREATE INDEX IF NOT EXISTS idx_banner_log_device ON banner_user_logs (banner_id, device_id);

