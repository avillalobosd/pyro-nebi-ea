const { pool } = require('./src/config/db');

async function migrate() {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        console.log("Adding/Modifying created_by to contracts...");
        try {
            await conn.query("ALTER TABLE contracts ADD COLUMN created_by VARCHAR(36) NULL");
        } catch (e) {
            console.log("Column created_by already exists, ensuring type...");
            await conn.query("ALTER TABLE contracts MODIFY COLUMN created_by VARCHAR(36) NULL");
        }

        console.log("Creating calls table...");
        await conn.query(`
            CREATE TABLE IF NOT EXISTS calls (
                id INT AUTO_INCREMENT PRIMARY KEY,
                contract_id INT NULL COMMENT 'Linked contract when converted',
                nombre_completo VARCHAR(255) NOT NULL,
                telefono VARCHAR(50),
                celular VARCHAR(50),
                municipio_id INT,
                direccion TEXT,
                fecha_programacion DATE,
                hora_programacion TIME,
                estatus_id INT DEFAULT 1,
                extra_data LONGTEXT,
                call_resolution TEXT,
                created_by VARCHAR(36),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (contract_id) REFERENCES contracts(id) ON DELETE SET NULL,
                FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        console.log("Creating call_history table...");
        await conn.query(`
            CREATE TABLE IF NOT EXISTS call_history (
                id INT AUTO_INCREMENT PRIMARY KEY,
                call_id INT NOT NULL,
                previous_status_id INT,
                new_status_id INT,
                changed_by_user_id VARCHAR(36),
                details TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (call_id) REFERENCES calls(id) ON DELETE CASCADE,
                FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        console.log("Migrating existing calls...");
        // Select type='llamada' from contracts
        const [existingCalls] = await conn.query("SELECT * FROM contracts WHERE type = 'llamada'");

        for (const c of existingCalls) {
            // transfer to calls
            const [res] = await conn.query(`
                INSERT INTO calls 
                (nombre_completo, telefono, celular, municipio_id, direccion, fecha_programacion, hora_programacion, estatus_id, extra_data, call_resolution, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                c.nombre_completo, c.telefono, c.celular, c.municipio_id, c.direccion,
                c.fecha_programacion, c.hora_programacion, c.estatus_id, c.extra_data, c.call_resolution, c.created_at
            ]);

            // Should we migrate history? It's in contract_history.
            // Complex to migrate history ids. We'll skip deep history migration for MVP or just log it.
            // But we should delete from contracts?
            // "Separar de la base de datos" -> implies moving.
            // Let's NOT delete yet to be safe, filtering in UI is enough.
            // Or user explicitly wants them separated.
            // I'll leave them in contracts for safety but new dashboard will read from 'calls'.
        }

        await conn.commit();
        console.log("Migration successful.");
    } catch (err) {
        await conn.rollback();
        console.error("Migration failed:", err);
    } finally {
        conn.release();
        process.exit();
    }
}

migrate();
