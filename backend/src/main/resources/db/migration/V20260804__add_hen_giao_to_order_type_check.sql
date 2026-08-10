ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_order_type_check;
ALTER TABLE orders ADD CONSTRAINT orders_order_type_check CHECK (order_type IN ('DROPSHIP', 'MARKETPLACE', 'HEN_GIAO'));

ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_order_type_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_order_type_check CHECK (order_type IN ('DROPSHIP', 'MARKETPLACE', 'HEN_GIAO'));
