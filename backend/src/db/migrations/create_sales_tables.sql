-- Create Sales Catalog
CREATE TABLE IF NOT EXISTS sales_catalog (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Contract Payments
CREATE TABLE IF NOT EXISTS contract_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    contract_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'Efectivo', -- Efectivo, Transferencia, etc.
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contract_id) REFERENCES contracts(id)
);

-- Create Contract Sales
CREATE TABLE IF NOT EXISTS contract_sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    contract_id INT NOT NULL,
    catalog_item_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL, -- Snapshot of price at time of sale
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (contract_id) REFERENCES contracts(id),
    FOREIGN KEY (catalog_item_id) REFERENCES sales_catalog(id)
);

-- Seed Dummy Data for Sales Catalog
INSERT INTO sales_catalog (name, price) VALUES 
('Manejo de Tubería', 150.00),
('Base de Medidor', 350.00),
('Protección', 200.00),
('Conexión Extra', 50.00);
