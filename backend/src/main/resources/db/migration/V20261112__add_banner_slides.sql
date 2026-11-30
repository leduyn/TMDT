-- Migration: Multi-slide & video banner support
ALTER TABLE banners ADD COLUMN IF NOT EXISTS auto_play BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE banners ADD COLUMN IF NOT EXISTS slide_interval_seconds INTEGER DEFAULT 4;
ALTER TABLE banners ALTER COLUMN image_url DROP NOT NULL;

CREATE TABLE IF NOT EXISTS banner_slides (
    id BIGSERIAL PRIMARY KEY,
    banner_id BIGINT NOT NULL REFERENCES banners(id) ON DELETE CASCADE,
    slide_order INTEGER NOT NULL DEFAULT 0,
    media_type VARCHAR(20) NOT NULL DEFAULT 'IMAGE',
    image_url VARCHAR(1000),
    mobile_image_url VARCHAR(1000),
    video_url VARCHAR(1000),
    title VARCHAR(255),
    subtitle VARCHAR(500),
    description TEXT,
    cta_label VARCHAR(100),
    action_type VARCHAR(30) NOT NULL DEFAULT 'NONE',
    action_target VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS idx_banner_slides_banner_order ON banner_slides(banner_id, slide_order, id);

