-- Product visibility rules by audience, geography, channel, tier, and category hierarchy

CREATE TABLE IF NOT EXISTS product_visibility_rules (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    action VARCHAR(10) NOT NULL,
    channel VARCHAR(10) NOT NULL DEFAULT 'ALL',
    scope_type VARCHAR(20) NOT NULL DEFAULT 'CATEGORY',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    start_date TIMESTAMP,
    end_date TIMESTAMP,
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

CREATE TABLE IF NOT EXISTS product_visibility_rule_products (
    rule_id BIGINT NOT NULL REFERENCES product_visibility_rules(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL,
    PRIMARY KEY (rule_id, product_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_rule_categories (
    rule_id BIGINT NOT NULL REFERENCES product_visibility_rules(id) ON DELETE CASCADE,
    category_id BIGINT NOT NULL,
    PRIMARY KEY (rule_id, category_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_rule_agencies (
    rule_id BIGINT NOT NULL REFERENCES product_visibility_rules(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL,
    PRIMARY KEY (rule_id, agency_id)
);

CREATE TABLE IF NOT EXISTS product_visibility_rule_customers (
    rule_id BIGINT NOT NULL REFERENCES product_visibility_rules(id) ON DELETE CASCADE,
    customer_id BIGINT NOT NULL,
    PRIMARY KEY (rule_id, customer_id)
);

CREATE INDEX IF NOT EXISTS idx_pvr_active_dates ON product_visibility_rules (active, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_pvr_prod_product ON product_visibility_rule_products (product_id);
CREATE INDEX IF NOT EXISTS idx_pvr_cat_category ON product_visibility_rule_categories (category_id);
CREATE INDEX IF NOT EXISTS idx_pvr_agency_agency ON product_visibility_rule_agencies (agency_id);
CREATE INDEX IF NOT EXISTS idx_pvr_cust_customer ON product_visibility_rule_customers (customer_id);

