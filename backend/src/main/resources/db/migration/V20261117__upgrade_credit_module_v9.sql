-- ====================================================================
-- V20261117__upgrade_credit_module_v9.sql
-- Nâng cấp Module Công nợ theo đặc tả V7/V8/V9:
-- 1. Thiết lập công nợ (HMN & KHN) theo vòng đời
-- 2. Giao dịch Tăng/Giảm công nợ theo cặp KH - NM với 15 hạng mục công việc
-- 3. Mở rộng agency_debts: Cấn trừ TBL, Khôi phục TBL, NM nợ KH
-- 4. Giao dịch Tăng/Giảm Tiền bảo lãnh (TBL)
-- 5. Lịch sử cấp bậc & Cấu hình kỳ xét cấp bậc [n] tháng
-- ====================================================================

-- 1. Bảng Thiết lập công nợ khách hàng (CustomerCreditSetting)
CREATE TABLE IF NOT EXISTS customer_credit_settings (
    id BIGSERIAL PRIMARY KEY,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    agency_code VARCHAR(100),
    agency_name VARCHAR(255),
    credit_limit DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    debt_term_days INT NOT NULL DEFAULT 0,
    effective_from TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    effective_to TIMESTAMP WITHOUT TIME ZONE,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING_EFFECTIVE, ACTIVE, INACTIVE, CANCELLED
    note TEXT,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ccs_agency_status ON customer_credit_settings(agency_id, status);
CREATE INDEX IF NOT EXISTS idx_ccs_effective_from ON customer_credit_settings(effective_from);

-- 2. Bảng Giao dịch Tăng/Giảm công nợ (DebtTransaction)
CREATE TABLE IF NOT EXISTS debt_transactions (
    id BIGSERIAL PRIMARY KEY,
    transaction_code VARCHAR(100) UNIQUE NOT NULL,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    agency_code VARCHAR(100),
    agency_name VARCHAR(255),
    customer_code VARCHAR(100),
    customer_name VARCHAR(255),
    transaction_type VARCHAR(30) NOT NULL, -- PAYMENT, ADJUSTMENT, SURCHARGE
    debt_type VARCHAR(30) NOT NULL,        -- ORDER_DEBT, INCREASE_DEBT, DECREASE_DEBT
    job_category VARCHAR(100) NOT NULL,    -- 15 hạng mục công việc
    amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    affects_revenue VARCHAR(20) NOT NULL DEFAULT 'NONE',    -- NONE, INCREASE, DECREASE
    affects_cash_inflow VARCHAR(20) NOT NULL DEFAULT 'NONE',-- NONE, INCREASE, DECREASE
    agency_type_snapshot VARCHAR(20) NOT NULL DEFAULT 'WHOLESALE', -- WHOLESALE, RETAIL
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, CONFIRMED, REJECTED
    content TEXT,
    reject_reason TEXT,
    confirmed_at TIMESTAMP WITHOUT TIME ZONE,
    confirmed_by VARCHAR(100),
    created_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dt_agency_customer ON debt_transactions(agency_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_dt_status ON debt_transactions(status);
CREATE INDEX IF NOT EXISTS idx_dt_confirmed_at ON debt_transactions(confirmed_at);

-- 3. Mở rộng bảng agency_debts
ALTER TABLE agency_debts ADD COLUMN IF NOT EXISTS customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE agency_debts ADD COLUMN IF NOT EXISTS guarantee_offset_value DOUBLE PRECISION NOT NULL DEFAULT 0.0;
ALTER TABLE agency_debts ADD COLUMN IF NOT EXISTS guarantee_restored_value DOUBLE PRECISION NOT NULL DEFAULT 0.0;
ALTER TABLE agency_debts ADD COLUMN IF NOT EXISTS buyer_debt_to_customer DOUBLE PRECISION NOT NULL DEFAULT 0.0;
ALTER TABLE agency_debts ADD COLUMN IF NOT EXISTS agency_type_snapshot VARCHAR(20) DEFAULT 'WHOLESALE';

-- 4. Bảng Giao dịch Tăng/Giảm Tiền bảo lãnh (GuaranteeTransaction)
CREATE TABLE IF NOT EXISTS guarantee_transactions (
    id BIGSERIAL PRIMARY KEY,
    transaction_code VARCHAR(100) UNIQUE NOT NULL,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    agency_code VARCHAR(100),
    agency_name VARCHAR(255),
    customer_code VARCHAR(100),
    customer_name VARCHAR(255),
    debt_code VARCHAR(100),
    transaction_type VARCHAR(30) NOT NULL, -- INCREASE_TBL, DECREASE_TBL
    job_category VARCHAR(100) NOT NULL,    -- DEPOSIT, RESTORE, ADJUST_DECREASE, REFUND, OFFSET
    amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    affects_cash_inflow VARCHAR(20) NOT NULL DEFAULT 'NONE', -- NONE, INCREASE, DECREASE
    content TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT', -- DRAFT, CONFIRMED, REJECTED
    reject_reason TEXT,
    confirmed_at TIMESTAMP WITHOUT TIME ZONE,
    confirmed_by VARCHAR(100),
    created_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_gt_agency_customer ON guarantee_transactions(agency_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_gt_status ON guarantee_transactions(status);

-- 5. Bảng Cấu hình kỳ xét cấp bậc (ranking_settings) & Lịch sử thay đổi cấp bậc (customer_rank_histories)
CREATE TABLE IF NOT EXISTS ranking_settings (
    id BIGSERIAL PRIMARY KEY,
    applied_period_months INT NOT NULL DEFAULT 3,
    next_period_months INT NOT NULL DEFAULT 3,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed giá trị mặc định cho ranking_settings nếu chưa có
INSERT INTO ranking_settings (id, applied_period_months, next_period_months, updated_at)
VALUES (1, 3, 3, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS customer_rank_histories (
    id BIGSERIAL PRIMARY KEY,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    agency_code VARCHAR(100),
    agency_name VARCHAR(255),
    old_rank VARCHAR(50),
    new_rank VARCHAR(50) NOT NULL,
    revenue_evaluated DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    source VARCHAR(50) NOT NULL, -- REACH_REVENUE, YEAR_END_RESET, INITIAL, TYPE_CHANGE
    note TEXT,
    changed_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_crh_agency ON customer_rank_histories(agency_id);
CREATE INDEX IF NOT EXISTS idx_crh_changed_at ON customer_rank_histories(changed_at);

-- 6. Mở rộng agent_credit với số dư TBL và tổng NM nợ KH
ALTER TABLE agent_credit ADD COLUMN IF NOT EXISTS guarantee_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0;
ALTER TABLE agent_credit ADD COLUMN IF NOT EXISTS total_buyer_debt DOUBLE PRECISION NOT NULL DEFAULT 0.0;

