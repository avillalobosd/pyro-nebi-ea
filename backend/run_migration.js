const fs = require('fs');
const path = require('path');
const { pool } = require('./src/config/db');

async function migrate() {
    try {
        const sql = fs.readFileSync(path.join(__dirname, 'database', 'create_chat_tables.sql'), 'utf8');
        console.log('Running migration...');
        await pool.query(sql);
        console.log('Migration completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
