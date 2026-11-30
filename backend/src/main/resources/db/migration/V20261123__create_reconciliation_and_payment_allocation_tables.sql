-- ====================================================================
-- V20261123__create_reconciliation_and_payment_allocation_tables.sql
-- Nâng cấp hệ thống Đối soát nguồn thanh toán công nợ và Nhật ký biến động Doanh thu thuần - Dòng tiền thu
-- ====================================================================

-- 1. Bổ sung trường thông tin nguồn thanh toán vào bảng debt_transactions
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS payment_source_type VARCHAR(50) DEFAULT 'BANK_TRANSFER';
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(100);
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS bank_reference_code VARCHAR(100);
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS receipt_attachment_url VARCHAR(500);
ALTER TABLE debt_transactions ADD COLUMN IF NOT EXISTS allocation_mode VARCHAR(30) DEFAULT 'FIFO';

-- 2. Bảng Phân bổ chi tiết thanh toán công nợ (DebtPaymentAllocation)
CREATE TABLE IF NOT EXISTS debt_payment_allocations (
    id BIGSERIAL PRIMARY KEY,
    transaction_id BIGINT REFERENCES debt_transactions(id) ON DELETE CASCADE,
    debt_id BIGINT NOT NULL REFERENCES agency_debts(id) ON DELETE CASCADE,
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    payment_source_type VARCHAR(50) NOT NULL DEFAULT 'BANK_TRANSFER',
    bank_name VARCHAR(100),
    bank_account_number VARCHAR(100),
    bank_reference_code VARCHAR(100),
    receipt_attachment_url VARCHAR(500),
    allocated_amount DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    debt_remaining_before DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    debt_remaining_after DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_dpa_tx ON debt_payment_allocations(transaction_id);
CREATE INDEX IF NOT EXISTS idx_dpa_debt ON debt_payment_allocations(debt_id);
CREATE INDEX IF NOT EXISTS idx_dpa_order ON debt_payment_allocations(order_id);
CREATE INDEX IF NOT EXISTS idx_dpa_source ON debt_payment_allocations(payment_source_type);

-- 3. Bảng Sổ cái & Nhật ký đối soát tài chính (FinancialAuditLedger)
CREATE TABLE IF NOT EXISTS financial_audit_ledger (
    id BIGSERIAL PRIMARY KEY,
    posting_date TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    period_month VARCHAR(7) NOT NULL, -- Định dạng YYYY-MM
    agency_id BIGINT NOT NULL REFERENCES agencies(id) ON DELETE CASCADE,
    agency_code VARCHAR(100),
    agency_name VARCHAR(255),
    customer_id BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    customer_code VARCHAR(100),
    customer_name VARCHAR(255),
    ref_type VARCHAR(50) NOT NULL, -- ORDER, DEBT_PAYMENT, ADJUSTMENT, SURCHARGE, GUARANTEE, RETURN
    ref_id BIGINT,
    ref_code VARCHAR(100),
    job_category VARCHAR(150),
    debt_delta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    net_revenue_delta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    cash_inflow_delta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    non_cash_offset_delta DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    accumulated_debt_balance DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    notes TEXT,
    created_by VARCHAR(100),
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fal_period ON financial_audit_ledger(period_month);
CREATE INDEX IF NOT EXISTS idx_fal_agency ON financial_audit_ledger(agency_id);
CREATE INDEX IF NOT EXISTS idx_fal_customer ON financial_audit_ledger(customer_id);
CREATE INDEX IF NOT EXISTS idx_fal_posting ON financial_audit_ledger(posting_date);
CREATE INDEX IF NOT EXISTS idx_fal_ref ON financial_audit_ledger(ref_type, ref_id);
