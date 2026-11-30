-- Migration: V20261125__create_activation_incentive_tables.sql
-- Description: Create tables for Activation Incentive (Chương trình Ưu đãi kích hoạt)

CREATE TABLE IF NOT EXISTS activation_incentive_programs (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    evaluation_days INT NOT NULL,
    min_orders INT NOT NULL,
    reward_rate DOUBLE PRECISION NOT NULL,
    max_reward_amount DOUBLE PRECISION,
    note TEXT,
    status VARCHAR(30) NOT NULL,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aip_status ON activation_incentive_programs(status);
CREATE INDEX IF NOT EXISTS idx_aip_dates ON activation_incentive_programs(start_date, end_date);

CREATE TABLE IF NOT EXISTS activation_incentive_provinces (
    program_id BIGINT NOT NULL REFERENCES activation_incentive_programs(id) ON DELETE CASCADE,
    province_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (program_id, province_name)
);

CREATE TABLE IF NOT EXISTS activation_incentive_regions (
    program_id BIGINT NOT NULL REFERENCES activation_incentive_programs(id) ON DELETE CASCADE,
    region_id BIGINT NOT NULL,
    PRIMARY KEY (program_id, region_id)
);

CREATE TABLE IF NOT EXISTS activation_incentive_excluded_agencies (
    program_id BIGINT NOT NULL REFERENCES activation_incentive_programs(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL,
    PRIMARY KEY (program_id, agency_id)
);

CREATE TABLE IF NOT EXISTS activation_incentive_histories (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES activation_incentive_programs(id) ON DELETE CASCADE,
    updated_by VARCHAR(100),
    change_type VARCHAR(50),
    note TEXT,
    snapshot_json TEXT,
    created_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aih_program_id ON activation_incentive_histories(program_id);

CREATE TABLE IF NOT EXISTS activation_incentive_participants (
    id BIGSERIAL PRIMARY KEY,
    program_id BIGINT NOT NULL REFERENCES activation_incentive_programs(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL UNIQUE REFERENCES agencies(id) ON DELETE CASCADE,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    participating_orders INT DEFAULT 0,
    accumulated_revenue DOUBLE PRECISION DEFAULT 0.0,
    estimated_reward DOUBLE PRECISION DEFAULT 0.0,
    eligible_reward DOUBLE PRECISION,
    validity_status VARCHAR(30) NOT NULL,
    processing_status VARCHAR(30) NOT NULL,
    payout_confirmed_by VARCHAR(100),
    payout_confirmed_at TIMESTAMP,
    payout_ref_code VARCHAR(100),
    payout_note TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aip_participant_program ON activation_incentive_participants(program_id);
CREATE INDEX IF NOT EXISTS idx_aip_participant_agency ON activation_incentive_participants(agency_id);
CREATE INDEX IF NOT EXISTS idx_aip_participant_status ON activation_incentive_participants(processing_status, validity_status);

CREATE TABLE IF NOT EXISTS activation_incentive_ledger_entries (
    id BIGSERIAL PRIMARY KEY,
    participant_id BIGINT NOT NULL REFERENCES activation_incentive_participants(id) ON DELETE CASCADE,
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL,
    reference_id VARCHAR(100),
    amount DOUBLE PRECISION NOT NULL,
    transaction_date TIMESTAMP NOT NULL,
    note TEXT,
    created_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_aip_ledger_participant ON activation_incentive_ledger_entries(participant_id);
CREATE INDEX IF NOT EXISTS idx_aip_ledger_agency ON activation_incentive_ledger_entries(agency_id);
