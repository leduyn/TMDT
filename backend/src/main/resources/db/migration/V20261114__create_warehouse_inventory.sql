-- Migration: Standard Warehouse & Inventory Management (WMS)
CREATE TABLE IF NOT EXISTS warehouses (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    province_name VARCHAR(150),
    manager_name VARCHAR(150),
    phone VARCHAR(50),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    note TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_stocks (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    on_hand_quantity INTEGER NOT NULL DEFAULT 0,
    min_stock_threshold INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_warehouse_stock_wh_prod UNIQUE (warehouse_id, product_id)
);

CREATE TABLE IF NOT EXISTS inventory_documents (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(60) NOT NULL UNIQUE,
    doc_type VARCHAR(30) NOT NULL,
    reason_type VARCHAR(40) NOT NULL,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    target_warehouse_id BIGINT REFERENCES warehouses(id),
    order_id BIGINT,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    doc_date TIMESTAMP NOT NULL DEFAULT NOW(),
    note TEXT,
    created_by_id BIGINT,
    created_by_name VARCHAR(255),
    confirmed_by_id BIGINT,
    confirmed_by_name VARCHAR(255),
    confirmed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_document_items (
    id BIGSERIAL PRIMARY KEY,
    document_id BIGINT NOT NULL REFERENCES inventory_documents(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id),
    quantity INTEGER NOT NULL,
    unit_cost DOUBLE PRECISION,
    before_quantity INTEGER,
    after_quantity INTEGER,
    note VARCHAR(500)
);

CREATE TABLE IF NOT EXISTS inventory_transactions (
    id BIGSERIAL PRIMARY KEY,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
    product_id BIGINT NOT NULL REFERENCES products(id),
    document_id BIGINT NOT NULL REFERENCES inventory_documents(id),
    document_code VARCHAR(60) NOT NULL,
    order_id BIGINT,
    tx_type VARCHAR(40) NOT NULL,
    quantity_change INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    actor_id BIGINT,
    actor_name VARCHAR(255),
    note TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS warehouse_id BIGINT;

CREATE INDEX IF NOT EXISTS idx_wh_stock_product ON warehouse_stocks(product_id);
CREATE INDEX IF NOT EXISTS idx_inv_doc_type_status ON inventory_documents(doc_type, status, doc_date DESC);
CREATE INDEX IF NOT EXISTS idx_inv_doc_order ON inventory_documents(order_id);
CREATE INDEX IF NOT EXISTS idx_inv_tx_wh_prod_date ON inventory_transactions(warehouse_id, product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inv_tx_prod_date ON inventory_transactions(product_id, created_at DESC);

