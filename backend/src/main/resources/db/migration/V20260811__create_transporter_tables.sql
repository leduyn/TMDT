-- Chành xe (transporter) tables — reference schema (Flyway disabled; ddl-auto:update creates tables from JPA entities)

-- 1. Transporters (chành xe)
CREATE TABLE IF NOT EXISTS transporters (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(150),
    phone VARCHAR(50),
    email VARCHAR(150),
    contact_person VARCHAR(150),
    note TEXT,
    address_id BIGINT,
    province_code BIGINT,
    ward_code BIGINT,
    province_name VARCHAR(150),
    ward_name VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_transporters_status ON transporters(status);

-- 2. Transporter contacts (người liên hệ)
CREATE TABLE IF NOT EXISTS transporter_contacts (
    id BIGSERIAL PRIMARY KEY,
    transporter_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    position VARCHAR(150),
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tc_transporter FOREIGN KEY (transporter_id) REFERENCES transporters(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tc_transporter_id ON transporter_contacts(transporter_id);

-- 3. Transporter routes (tuyến vận chuyển)
CREATE TABLE IF NOT EXISTS transporter_routes (
    id BIGSERIAL PRIMARY KEY,
    transporter_id BIGINT NOT NULL,
    route_name VARCHAR(255),
    origin_address_id BIGINT,
    origin_province_code BIGINT,
    origin_province_name VARCHAR(150),
    origin_ward_code BIGINT,
    origin_ward_name VARCHAR(150),
    dest_address_id BIGINT,
    dest_province_code BIGINT,
    dest_province_name VARCHAR(150),
    dest_ward_code BIGINT,
    dest_ward_name VARCHAR(150),
    delivery_days INT,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tr_transporter FOREIGN KEY (transporter_id) REFERENCES transporters(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tr_dest ON transporter_routes(dest_province_code, dest_ward_code);
CREATE INDEX IF NOT EXISTS idx_tr_origin ON transporter_routes(origin_province_code, origin_ward_code);
CREATE INDEX IF NOT EXISTS idx_tr_transporter_id ON transporter_routes(transporter_id);

-- 4. Vehicles (xe)
CREATE TABLE IF NOT EXISTS vehicles (
    id BIGSERIAL PRIMARY KEY,
    transporter_id BIGINT NOT NULL,
    plate_number VARCHAR(50),
    vehicle_type VARCHAR(100),
    capacity DOUBLE PRECISION,
    is_active BOOLEAN DEFAULT TRUE,
    route_id BIGINT,
    driver_id BIGINT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vehicle_transporter FOREIGN KEY (transporter_id) REFERENCES transporters(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_vehicles_transporter_id ON vehicles(transporter_id);

-- 5. Drivers (tài xế)
CREATE TABLE IF NOT EXISTS drivers (
    id BIGSERIAL PRIMARY KEY,
    transporter_id BIGINT NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    license_number VARCHAR(50),
    route_id BIGINT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_driver_transporter FOREIGN KEY (transporter_id) REFERENCES transporters(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_drivers_transporter_id ON drivers(transporter_id);

-- 6. Customer ↔ Transporter usage history (N-N, scoped by employee)
CREATE TABLE IF NOT EXISTS customer_transporter_usages (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    transporter_id BIGINT NOT NULL,
    created_by_id BIGINT,
    usage_count INT NOT NULL DEFAULT 1,
    completed_count INT NOT NULL DEFAULT 0,
    last_used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_customer_transporter_creator UNIQUE (customer_id, transporter_id, created_by_id)
);

CREATE INDEX IF NOT EXISTS idx_ctu_customer_created_usage
    ON customer_transporter_usages(customer_id, created_by_id, usage_count DESC, last_used_at DESC);

-- 7. Order ↔ Transporter snapshot (1-1)
CREATE TABLE IF NOT EXISTS order_transporters (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL UNIQUE,
    transporter_id BIGINT,
    transporter_code VARCHAR(50),
    transporter_name VARCHAR(255),
    transporter_phone VARCHAR(50),
    contact_name VARCHAR(150),
    contact_phone VARCHAR(50),
    route_id BIGINT,
    route_name VARCHAR(255),
    origin_province_code BIGINT,
    origin_province_name VARCHAR(150),
    origin_ward_code BIGINT,
    origin_ward_name VARCHAR(150),
    dest_province_code BIGINT,
    dest_province_name VARCHAR(150),
    dest_ward_code BIGINT,
    dest_ward_name VARCHAR(150),
    plate_number VARCHAR(50),
    driver_name VARCHAR(255),
    driver_phone VARCHAR(50),
    selected_by_id BIGINT,
    selected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) DEFAULT 'PENDING_PICKUP',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ot_transporter_id ON order_transporters(transporter_id);

-- 8. Transporter selection audit log
CREATE TABLE IF NOT EXISTS transporter_selection_logs (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT,
    customer_id BIGINT,
    transporter_id BIGINT,
    action VARCHAR(20), -- SELECTED | CHANGED | REMOVED | STATUS_UPDATED
    previous_transporter_id BIGINT,
    by_user_id BIGINT,
    source VARCHAR(20),
    detail VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tsl_order_id ON transporter_selection_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_tsl_customer_id ON transporter_selection_logs(customer_id);