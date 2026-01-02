-- Initial Schema for Gas Installation System

SET FOREIGN_KEY_CHECKS = 0;

-- Drop tables if they exist to ensure clean slate (ONLY USE IF CONFIRMED EMPTY OR RESETTING)
-- DROP TABLE IF EXISTS contracts;
-- DROP TABLE IF EXISTS catalogs;
-- DROP TABLE IF EXISTS catalog_types;
-- DROP TABLE IF EXISTS users;
-- DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description VARCHAR(255)
);

INSERT IGNORE INTO roles (id, name, description) VALUES
(1, 'Administrador', 'Acceso completo al sistema'),
(2, 'Capturista', 'Captura de contratos'),
(3, 'Vendedor', 'Gestión de ventas'),
(4, 'Instalador', 'Instalación de servicios');

-- 2. Users used UUID in plan but INT might be easier for legacy compatibility? 
-- Plan said UUID for users. Let's stick to UUID for users as per plan, but use VARCHAR(36).
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role_id INT,
    is_active BOOLEAN DEFAULT TRUE,
    default_route VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. Catalog Types
CREATE TABLE IF NOT EXISTS catalog_types (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO catalog_types (id, name) VALUES
(1, 'Estatus'),
(2, 'Municipio'),
(3, 'Campaña'),
(4, 'Vendedor'),
(5, 'Instalador'), -- Note: This might overlap with Users role, but catalogs are often for dropdowns
(6, 'Forma de Pago'),
(7, 'Gestores');

-- 4. Catalogs
CREATE TABLE IF NOT EXISTS catalogs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    catalog_type_id INT,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (catalog_type_id) REFERENCES catalog_types(id)
);

-- Seed basic catalogs
INSERT IGNORE INTO catalogs (catalog_type_id, name) VALUES
(1, 'Pendiente'), (1, 'En Proceso'), (1, 'Completado'), (1, 'Cancelado'),
(2, 'Monterrey'), (2, 'Guadalupe'), (2, 'San Nicolás'), (2, 'Apodaca'),
(6, 'Efectivo'), (6, 'Tarjeta de Crédito'), (6, 'Transferencia');

-- 5. Contracts
CREATE TABLE IF NOT EXISTS contracts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    no_cliente INT,
    nombre_completo VARCHAR(150),
    calle VARCHAR(100),
    numero_portal INT,
    colonia VARCHAR(100),
    municipio_id INT,
    direccion VARCHAR(255),
    celular VARCHAR(20),
    telefono VARCHAR(20),
    correo_electronico VARCHAR(100),
    estatus_id INT,
    fecha_contrato DATE,
    campana_id INT,
    vendido_por_id INT,
    folio_solicitud_contrato VARCHAR(50),
    num_at VARCHAR(50),
    instalador_prueba_id VARCHAR(36),
    instalador_cx_id VARCHAR(36),
    fecha_prueba DATE,
    hora_prueba TIME,
    fecha_programacion DATE,
    hora_programacion TIME,
    fecha_instalacion DATE,
    poliza INT,
    comentarios_instalacion TEXT,
    costo_cotizacion DECIMAL(10,2),
    comision_venta DECIMAL(10,2),
    cobro_final DECIMAL(10,2),
    saldo DECIMAL(10,2),
    forma_pago_id INT,
    folio_cobro VARCHAR(50),
    fecha_pago_comision DATE,
    medidor VARCHAR(50),
    regulador VARCHAR(50),
    color VARCHAR(20),
    empresa_calidad VARCHAR(100),
    colaboracion_comercial VARCHAR(100),
    solicitud_zeus VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (municipio_id) REFERENCES catalogs(id),
    FOREIGN KEY (estatus_id) REFERENCES catalogs(id),
    FOREIGN KEY (campana_id) REFERENCES catalogs(id),
    FOREIGN KEY (vendido_por_id) REFERENCES catalogs(id),
    FOREIGN KEY (forma_pago_id) REFERENCES catalogs(id),
    FOREIGN KEY (instalador_prueba_id) REFERENCES users(id),
    FOREIGN KEY (instalador_cx_id) REFERENCES users(id)
);
