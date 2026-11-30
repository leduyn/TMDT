-- V20261120__add_order_payment_notified_columns.sql
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_notified BOOLEAN DEFAULT FALSE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_notified_amount NUMERIC(18, 2);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_notified_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_notice_note TEXT;
