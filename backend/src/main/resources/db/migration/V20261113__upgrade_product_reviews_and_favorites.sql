-- Migration: Upgrade product reviews & add product favorites / metrics cache
ALTER TABLE products ADD COLUMN IF NOT EXISTS average_rating DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS review_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS favorite_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE product_reviews ALTER COLUMN customer_id DROP NOT NULL;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS reviewer_type VARCHAR(30) DEFAULT 'USER';
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS reviewer_id BIGINT;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS reviewer_name VARCHAR(255);
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS order_id BIGINT;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS verified_purchase BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS media_urls TEXT;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'VISIBLE';
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS admin_reply TEXT;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS replied_at TIMESTAMP;
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS replied_by VARCHAR(150);
ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

-- Backfill reviewer_type / reviewer_id for existing legacy rows linked to users
UPDATE product_reviews
SET reviewer_type = 'USER', reviewer_id = customer_id
WHERE reviewer_id IS NULL AND customer_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS product_favorites (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    principal_type VARCHAR(30) NOT NULL,
    principal_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_product_favorite_principal UNIQUE (product_id, principal_type, principal_id)
);

CREATE INDEX IF NOT EXISTS idx_product_fav_principal ON product_favorites(principal_type, principal_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_reviews_prod_status ON product_reviews(product_id, status, created_at DESC);
