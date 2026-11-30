-- V20261119__add_email_to_customer_and_order_invoice.sql
-- Thêm email vào bảng customers (nếu chưa có)
ALTER TABLE customers ADD COLUMN IF NOT EXISTS email VARCHAR(255);

-- Thêm invoice_email vào bảng orders (nếu chưa có)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_email VARCHAR(255);
