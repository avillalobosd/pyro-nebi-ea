const fs = require('fs');
const path = require('path');
const { pool } = require('./src/config/db');

const applyMigration = async () => {
    try {
        const sqlPath = path.join(__dirname, 'database', 'create_crm_table.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        await pool.query(sql);
        console.log('✅ CRM table migration applied.');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

applyMigration();
