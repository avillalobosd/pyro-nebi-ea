const { pool } = require('./src/config/db');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
    try {
        const sql = fs.readFileSync(path.join(__dirname, 'src/db/migrations/create_sales_tables.sql'), 'utf8');
        // Split by semicolon to handle multiple statements if client doesn't support multi-statements
        const statements = sql.split(';').filter(s => s.trim().length > 0);

        for (const statement of statements) {
            await pool.query(statement);
        }

        console.log('Sales tables migration run successfully');
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

runMigration();
