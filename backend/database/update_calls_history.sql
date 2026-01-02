-- 1. RESET DATA (As requested)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE contract_evidence;
TRUNCATE TABLE contracts;
SET FOREIGN_KEY_CHECKS = 1;

-- 2. MODIFY CONTRACTS TABLE
ALTER TABLE contracts 
ADD COLUMN type ENUM('visita', 'llamada') NOT NULL DEFAULT 'visita',
ADD COLUMN call_resolution TEXT NULL;

-- 3. CREATE HISTORY TABLE
CREATE TABLE IF NOT EXISTS contract_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    contract_id INT NOT NULL,
    previous_status_id INT NULL,
    new_status_id INT NOT NULL,
    changed_by_user_id VARCHAR(36) NULL,
    details TEXT NULL, -- Store generic details like "Evidence uploaded", "Rescheduled"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE CASCADE,
    FOREIGN KEY (previous_status_id) REFERENCES catalogs(id),
    FOREIGN KEY (new_status_id) REFERENCES catalogs(id),
    FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
);
