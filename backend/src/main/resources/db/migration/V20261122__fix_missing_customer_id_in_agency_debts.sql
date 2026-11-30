-- Migration: Fix missing customer_id in agency_debts from orders
UPDATE agency_debts d
SET customer_id = o.customer_id,
    customer_code = COALESCE(c.customer_code, c.organization_name)
FROM orders o
JOIN customers c ON o.customer_id = c.id
WHERE d.order_id = o.id AND d.customer_id IS NULL AND o.customer_id IS NOT NULL;
