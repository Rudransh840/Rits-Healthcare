-- Migration: Add Vouchers Table and Claim Voucher Column

-- Create vouchers table
CREATE TABLE IF NOT EXISTS vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  claim_id INT NOT NULL,
  voucher_number VARCHAR(50) UNIQUE NOT NULL,
  voucher_amount DECIMAL(10,2) NOT NULL,
  payment_destination VARCHAR(20),
  payee_name VARCHAR(255),
  sap_reference VARCHAR(100),
  status VARCHAR(30) DEFAULT 'GENERATED',
  generated_by INT,
  generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  payment_date DATETIME NULL,
  remarks TEXT NULL
);

-- Create indexes on vouchers table
CREATE INDEX idx_voucher_claim ON vouchers(claim_id);
CREATE INDEX idx_voucher_number ON vouchers(voucher_number);
CREATE INDEX idx_voucher_status ON vouchers(status);

-- Extend claims table to support voucher reference
ALTER TABLE claims
ADD COLUMN voucher_number VARCHAR(50) NULL;
