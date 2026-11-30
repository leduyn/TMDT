-- V20261121__create_credit_policy_configs.sql
CREATE TABLE IF NOT EXISTS credit_policy_configs (
    id BIGSERIAL PRIMARY KEY,
    policy_key VARCHAR(50) NOT NULL UNIQUE,
    policy_name VARCHAR(255) NOT NULL,
    daily_overdue_interest_rate NUMERIC(10, 6) DEFAULT 0.0004,
    grace_period_days INT DEFAULT 2,
    default_debt_term_days INT DEFAULT 30,
    pending_order_hold_timeout_hours INT DEFAULT 2,
    acoin_conversion_rate NUMERIC(18, 2) DEFAULT 100000,
    is_active BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100)
);

INSERT INTO credit_policy_configs (
    policy_key, policy_name, daily_overdue_interest_rate, grace_period_days,
    default_debt_term_days, pending_order_hold_timeout_hours, acoin_conversion_rate, is_active, updated_at, updated_by
) VALUES (
    'DEFAULT', 'Chính sách công nợ chuẩn', 0.0004, 2, 30, 2, 100000, TRUE, CURRENT_TIMESTAMP, 'SYSTEM'
) ON CONFLICT (policy_key) DO NOTHING;
