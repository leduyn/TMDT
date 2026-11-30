-- ====================================================================
-- V20261118__upgrade_order_module_v10.sql
-- Nâng cấp Module Order đồng bộ với Module Công nợ V9 & Vận hành Tân Thịnh:
-- 1. Bổ sung customer_code cho bảng customers (Người mua)
-- 2. Mở rộng bảng orders: blocking_reasons, primary_case, snapshots,
--    hẹn giờ 2h giữ tồn kho, 30p app cancellable, shipping fee & refund
-- 3. Tạo bảng thiết lập phí giao hàng: shipping_fee_settings
-- 4. Tạo bảng chính sách hoàn phí: shipping_refund_policies & histories
-- ====================================================================

-- 1. Bổ sung customer_code cho customers
ALTER TABLE customers ADD COLUMN IF NOT EXISTS customer_code VARCHAR(50);
UPDATE customers SET customer_code = 'NM_' || LPAD(id::text, 6, '0') WHERE customer_code IS NULL;
CREATE INDEX IF NOT EXISTS idx_customers_customer_code ON customers(customer_code);

-- 2. Mở rộng bảng orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_code VARCHAR(100);
UPDATE orders SET order_code = 'DH_' || LPAD(id::text, 6, '0') WHERE order_code IS NULL;
CREATE INDEX IF NOT EXISTS idx_orders_order_code ON orders(order_code);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS blocking_reasons TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS primary_case VARCHAR(50);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS overdue_amount_snapshot DOUBLE PRECISION DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS over_limit_amount_snapshot DOUBLE PRECISION DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS debt_term_days_snapshot INT DEFAULT 0;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_shipping_fee_supported BOOLEAN DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_fee DOUBLE PRECISION DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_refund_amount DOUBLE PRECISION DEFAULT 0.0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_refund_policy_id BIGINT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_refund_note VARCHAR(255);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS auto_cancel_at TIMESTAMP WITHOUT TIME ZONE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS app_cancellable_until TIMESTAMP WITHOUT TIME ZONE;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_name VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_tax_code VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_address TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS buyer_email VARCHAR(255);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address_name VARCHAR(255);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_contact_name VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_phone VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_type VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_note VARCHAR(255);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS internal_note TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS app_note TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_primary_case ON orders(primary_case);
CREATE INDEX IF NOT EXISTS idx_orders_auto_cancel_at ON orders(auto_cancel_at);

-- 3. Bảng Phí giao hàng toàn hệ thống (ShippingFeeSetting)
CREATE TABLE IF NOT EXISTS shipping_fee_settings (
    id BIGSERIAL PRIMARY KEY,
    fee_amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    effective_date TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed mức phí mặc định = 0.0 nếu chưa có
INSERT INTO shipping_fee_settings (fee_amount, effective_date, updated_by)
SELECT 0.0, CURRENT_TIMESTAMP, 'SYSTEM'
WHERE NOT EXISTS (SELECT 1 FROM shipping_fee_settings);

-- 4. Bảng Chính sách hoàn phí theo cấp bậc (ShippingRefundPolicy)
CREATE TABLE IF NOT EXISTS shipping_refund_policies (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    effective_from TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    effective_to TIMESTAMP WITHOUT TIME ZONE,
    target_rank VARCHAR(50) NOT NULL DEFAULT 'ALL', -- ALL, CHUA_XEP_HANG, THACH_ANH, HO_PHACH, NGOC_BICH, HONG_NGOC, THIEN_THACH
    app_enabled BOOLEAN DEFAULT TRUE,
    min_order_value_app DOUBLE PRECISION DEFAULT 0.0,
    refund_note_app VARCHAR(255),
    cms_enabled BOOLEAN DEFAULT TRUE,
    min_order_value_cms DOUBLE PRECISION DEFAULT 0.0,
    refund_note_cms VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT', -- DRAFT, PENDING, ACTIVE, INACTIVE, CANCELLED
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_srp_status ON shipping_refund_policies(status);
CREATE INDEX IF NOT EXISTS idx_srp_target_rank ON shipping_refund_policies(target_rank);
CREATE INDEX IF NOT EXISTS idx_srp_effective ON shipping_refund_policies(effective_from, effective_to);

-- 5. Bảng Lịch sử chính sách hoàn phí (ShippingRefundPolicyHistory)
CREATE TABLE IF NOT EXISTS shipping_refund_policy_histories (
    id BIGSERIAL PRIMARY KEY,
    policy_id BIGINT NOT NULL REFERENCES shipping_refund_policies(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL,
    effective_from TIMESTAMP WITHOUT TIME ZONE,
    effective_to TIMESTAMP WITHOUT TIME ZONE,
    updated_by VARCHAR(100),
    note VARCHAR(255),
    status VARCHAR(50),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_srph_policy_id ON shipping_refund_policy_histories(policy_id);

