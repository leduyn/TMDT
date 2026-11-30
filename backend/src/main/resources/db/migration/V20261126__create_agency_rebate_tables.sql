-- Migration: V20261126__create_agency_rebate_tables.sql
-- Description: Create tables for Agency Rebate & Commission System (Chiết khấu / hoa hồng doanh số theo mốc bậc thang)

-- 1. Bổ sung cờ commission_eligible vào bảng products
ALTER TABLE products ADD COLUMN IF NOT EXISTS commission_eligible BOOLEAN DEFAULT TRUE;

-- 2. Bảng chương trình chiết khấu
CREATE TABLE IF NOT EXISTS agency_rebate_programs (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    target_metric VARCHAR(30) NOT NULL DEFAULT 'REVENUE', -- REVENUE (doanh thu tiền), QUANTITY (số lượng sản phẩm)
    calculation_method VARCHAR(30) NOT NULL DEFAULT 'HIGHEST_TIER_FULL', -- HIGHEST_TIER_FULL, PROGRESSIVE_TIER
    rebate_type VARCHAR(30) NOT NULL DEFAULT 'PERCENTAGE', -- PERCENTAGE (%), FIXED_AMOUNT_PER_UNIT (VNĐ/đơn vị)
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE', -- DRAFT, ACTIVE, CLOSED
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_arp_status ON agency_rebate_programs(status);
CREATE INDEX IF NOT EXISTS idx_arp_dates ON agency_rebate_programs(start_date, end_date);

-- 3. Bảng các mốc / bậc thang chiết khấu
CREATE TABLE IF NOT EXISTS agency_rebate_tiers (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES agency_rebate_programs(id) ON DELETE CASCADE,
    tier_index INT NOT NULL,
    min_threshold DOUBLE PRECISION NOT NULL,
    max_threshold DOUBLE PRECISION,
    reward_rate DOUBLE PRECISION NOT NULL, -- % hoặc số tiền
    bonus_fixed_amount DOUBLE PRECISION DEFAULT 0.0,
    tier_label VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_art_program_id ON agency_rebate_tiers(program_id);

-- 4. Bảng bộ lọc đối tượng đại lý
CREATE TABLE IF NOT EXISTS agency_rebate_audience_filters (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL UNIQUE REFERENCES agency_rebate_programs(id) ON DELETE CASCADE,
    agency_types VARCHAR(255) DEFAULT 'ALL', -- ALL, WHOLESALE, RETAIL
    rank_levels VARCHAR(500) DEFAULT 'ALL', -- ALL, BRONZE, SILVER, GOLD, PLATINUM, DIAMOND
    provinces TEXT DEFAULT 'ALL', -- ALL hoặc danh sách tỉnh phân cách bởi dấu phẩy
    specific_agency_ids TEXT, -- Danh sách ID đại lý chỉ định (whitelist)
    excluded_agency_ids TEXT  -- Danh sách ID đại lý loại trừ (blacklist)
);

-- 5. Bảng sản phẩm / danh mục loại trừ không hưởng chiết khấu
CREATE TABLE IF NOT EXISTS agency_rebate_product_exclusions (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES agency_rebate_programs(id) ON DELETE CASCADE,
    exclusion_type VARCHAR(30) NOT NULL, -- PRODUCT, CATEGORY, BRAND
    target_id BIGINT NOT NULL,
    target_name VARCHAR(255),
    reason VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_arpe_program_id ON agency_rebate_product_exclusions(program_id);

-- 6. Bảng theo dõi kết quả tích lũy theo kỳ của đại lý
CREATE TABLE IF NOT EXISTS agency_rebate_participants (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES agency_rebate_programs(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    eligible_revenue DOUBLE PRECISION DEFAULT 0.0,
    eligible_quantity INT DEFAULT 0,
    order_count INT DEFAULT 0,
    current_tier_id BIGINT REFERENCES agency_rebate_tiers(id) ON DELETE SET NULL,
    current_rebate_rate DOUBLE PRECISION DEFAULT 0.0,
    estimated_rebate_amount DOUBLE PRECISION DEFAULT 0.0,
    final_approved_amount DOUBLE PRECISION DEFAULT 0.0,
    paid_amount DOUBLE PRECISION DEFAULT 0.0,
    status VARCHAR(30) NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, FINALIZED, PARTIALLY_PAID, PAID
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_rebate_program_agency UNIQUE (program_id, agency_id)
);

CREATE INDEX IF NOT EXISTS idx_arp_agency_id ON agency_rebate_participants(agency_id);
CREATE INDEX IF NOT EXISTS idx_arp_program_agency ON agency_rebate_participants(program_id, agency_id);

-- 7. Sổ chi tiết đơn hàng đóng góp
CREATE TABLE IF NOT EXISTS agency_rebate_ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    participant_id BIGINT NOT NULL REFERENCES agency_rebate_participants(id) ON DELETE CASCADE,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    order_code VARCHAR(50),
    entry_date TIMESTAMP NOT NULL,
    transaction_type VARCHAR(20) NOT NULL, -- ORDER, RETURN
    order_gross_amount DOUBLE PRECISION DEFAULT 0.0,
    eligible_amount DOUBLE PRECISION DEFAULT 0.0,
    eligible_quantity INT DEFAULT 0,
    excluded_amount DOUBLE PRECISION DEFAULT 0.0,
    excluded_items_detail TEXT,
    buyer_code VARCHAR(50),
    buyer_name VARCHAR(255),
    note VARCHAR(500)
);

CREATE INDEX IF NOT EXISTS idx_arle_participant_id ON agency_rebate_ledger_entries(participant_id);
CREATE INDEX IF NOT EXISTS idx_arle_order_id ON agency_rebate_ledger_entries(order_id);

-- 8. Lịch sử chi trả chiết khấu
CREATE TABLE IF NOT EXISTS agency_rebate_payments (
    id BIGSERIAL PRIMARY KEY,
    participant_id BIGINT NOT NULL REFERENCES agency_rebate_participants(id) ON DELETE CASCADE,
    payment_method VARCHAR(30) NOT NULL, -- DEBT_DEDUCTION, BANK_TRANSFER, CASH
    amount DOUBLE PRECISION NOT NULL,
    debt_transaction_id BIGINT,
    payment_reference VARCHAR(100),
    note TEXT,
    approved_by VARCHAR(100),
    approved_at TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED'
);

CREATE INDEX IF NOT EXISTS idx_arpay_participant_id ON agency_rebate_payments(participant_id);
