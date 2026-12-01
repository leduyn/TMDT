-- Migration: Create Notification Management & Mobile Push tables (v1.1)

CREATE TABLE IF NOT EXISTS notification_campaigns (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    detail_content TEXT,
    image_url VARCHAR(500),
    category VARCHAR(30) NOT NULL DEFAULT 'PROMOTION',

    target_type VARCHAR(30) NOT NULL DEFAULT 'ALL_AGENCIES',
    target_agency_type VARCHAR(20),
    target_agency_ids_json TEXT,

    action_type VARCHAR(30) NOT NULL DEFAULT 'NONE',
    action_target VARCHAR(500),
    attached_product_ids_json TEXT,
    attached_category_ids_json TEXT,
    linked_promotion_type VARCHAR(30),
    linked_promotion_id BIGINT,

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    scheduled_at TIMESTAMP,
    sent_at TIMESTAMP,
    total_recipients INTEGER NOT NULL DEFAULT 0,
    sent_push_count INTEGER NOT NULL DEFAULT 0,
    failed_push_count INTEGER NOT NULL DEFAULT 0,
    created_by VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notif_campaigns_status_sched
    ON notification_campaigns (status, scheduled_at);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    campaign_id BIGINT REFERENCES notification_campaigns(id) ON DELETE SET NULL,
    recipient_type VARCHAR(30) NOT NULL,
    recipient_id BIGINT NOT NULL,
    agency_id BIGINT,
    category VARCHAR(30) NOT NULL,
    event_code VARCHAR(80) NOT NULL,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    image_url VARCHAR(500),
    has_rich_content BOOLEAN NOT NULL DEFAULT FALSE,
    reference_type VARCHAR(50),
    reference_id BIGINT,
    metadata_json TEXT,
    dedup_key VARCHAR(150),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMP,
    push_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    push_error TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
    ON notifications (recipient_type, recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
    ON notifications (recipient_type, recipient_id, is_read);

CREATE INDEX IF NOT EXISTS idx_notifications_campaign_read
    ON notifications (campaign_id, is_read)
    WHERE campaign_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_dedup_key
    ON notifications (dedup_key)
    WHERE dedup_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS notification_device_tokens (
    id BIGSERIAL PRIMARY KEY,
    recipient_type VARCHAR(30) NOT NULL,
    recipient_id BIGINT NOT NULL,
    expo_push_token VARCHAR(255) NOT NULL UNIQUE,
    platform VARCHAR(20) NOT NULL DEFAULT 'ANDROID',
    device_name VARCHAR(150),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notif_tokens_recipient_active
    ON notification_device_tokens (recipient_type, recipient_id, active);
