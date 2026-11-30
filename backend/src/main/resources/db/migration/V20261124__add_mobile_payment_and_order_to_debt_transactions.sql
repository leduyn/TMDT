-- Migration: Bổ sung trường order_id, target_debt_id, is_from_mobile vào debt_transactions
-- Hỗ trợ tạo giao dịch thanh toán VietQR từ App Mobile để Admin duyệt

ALTER TABLE debt_transactions 
ADD COLUMN IF NOT EXISTS order_id BIGINT,
ADD COLUMN IF NOT EXISTS target_debt_id BIGINT,
ADD COLUMN IF NOT EXISTS is_from_mobile BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_debt_transactions_order_id ON debt_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_debt_transactions_target_debt_id ON debt_transactions(target_debt_id);
CREATE INDEX IF NOT EXISTS idx_debt_transactions_is_from_mobile ON debt_transactions(is_from_mobile);
