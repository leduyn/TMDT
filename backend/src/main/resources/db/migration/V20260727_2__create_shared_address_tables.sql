-- Create standalone shared address master table
CREATE TABLE IF NOT EXISTS addresses (
    id BIGSERIAL PRIMARY KEY,
    full_address TEXT NOT NULL,
    street_address VARCHAR(255),
    ward_name VARCHAR(150),
    ward_code BIGINT,
    district_name VARCHAR(150),
    district_code BIGINT,
    province_name VARCHAR(150),
    province_code BIGINT,
    search_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_addresses_province ON addresses(province_code);
CREATE INDEX IF NOT EXISTS idx_addresses_ward ON addresses(ward_code);
CREATE INDEX IF NOT EXISTS idx_addresses_search ON addresses(search_text);

-- Create customer address mappings table
CREATE TABLE IF NOT EXISTS customer_address_mappings (
    id BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    address_id BIGINT NOT NULL,
    address_type VARCHAR(20) DEFAULT 'SHIPPING',
    receiver_name VARCHAR(150),
    receiver_phone VARCHAR(50),
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cust_map_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_cust_map_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_cust_map_cust_id ON customer_address_mappings(customer_id);
CREATE INDEX IF NOT EXISTS idx_cust_map_addr_id ON customer_address_mappings(address_id);

-- Create agency address mappings table
CREATE TABLE IF NOT EXISTS agency_address_mappings (
    id BIGSERIAL PRIMARY KEY,
    agency_id BIGINT NOT NULL,
    address_id BIGINT NOT NULL,
    address_type VARCHAR(20) DEFAULT 'SHIPPING',
    receiver_name VARCHAR(150),
    receiver_phone VARCHAR(50),
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agency_map_agency FOREIGN KEY (agency_id) REFERENCES agencies(id) ON DELETE CASCADE,
    CONSTRAINT fk_agency_map_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_agency_map_agency_id ON agency_address_mappings(agency_id);
CREATE INDEX IF NOT EXISTS idx_agency_map_addr_id ON agency_address_mappings(address_id);
