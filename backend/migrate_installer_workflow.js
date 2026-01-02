const { pool } = require('./src/config/db');

const migrate = async () => {
    try {
        console.log('Starting Installer Workflow Migration...');

        // 1. Create contract_evidence table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS contract_evidence (
                id INT PRIMARY KEY AUTO_INCREMENT,
                contract_id INT NOT NULL,
                user_id VARCHAR(36) NOT NULL,
                type ENUM('completion', 'reschedule') NOT NULL,
                file_url VARCHAR(255),
                comment TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (contract_id) REFERENCES contracts(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
        `);
        console.log('✅ Created table: contract_evidence');

        // 2. Add New Statuses to Catalogs (Type ID 1 = Estatus)
        // Check if they exist first to avoid duplicates (though INSERT IGNORE works if we had unique keys on name+type, but standard schema might not)
        const newStatuses = [
            'En Camino',
            'Trabajando',
            'Reagendado (Por Revisar)',
            'Completado (Por Revisar)'
        ];

        for (const status of newStatuses) {
            // Check existence
            const [rows] = await pool.query('SELECT id FROM catalogs WHERE catalog_type_id = 1 AND name = ?', [status]);
            if (rows.length === 0) {
                await pool.query('INSERT INTO catalogs (catalog_type_id, name) VALUES (1, ?)', [status]);
                console.log(`✅ Added status: ${status}`);
            } else {
                console.log(`ℹ️ Status already exists: ${status}`);
            }
        }

        console.log('Migration completed successfully.');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
};

migrate();
