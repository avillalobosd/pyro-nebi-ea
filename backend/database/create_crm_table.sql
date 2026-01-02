CREATE TABLE IF NOT EXISTS crm_interactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    contract_id INT NULL, -- Can be null if it's a prospect call not yet linked to a contract? Or maybe just link to contract always? Let's generic it.
    client_name VARCHAR(150), -- If no contract yet
    phone_number VARCHAR(20),
    interaction_type ENUM('Llamada Entrante', 'Llamada Saliente', 'Visita', 'Mensaje') DEFAULT 'Llamada Saliente',
    result VARCHAR(100), -- 'Contestó', 'Buzón', 'Interesado', 'No Interesado', 'Agendado'
    notes TEXT,
    scheduled_date DATE NULL, -- For callbacks or appointments
    scheduled_time TIME NULL,
    status ENUM('Pendiente', 'Completado', 'Cancelado') DEFAULT 'Completado', -- If scheduled, it's pending. If log, it's completed.
    created_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id),
    FOREIGN KEY (contract_id) REFERENCES contracts(id)
);
