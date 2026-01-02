const { pool } = require('./src/config/db');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function runMigration() {
    try {
        const sql = fs.readFileSync(path.join(__dirname, 'src/db/migrations/update_fields_for_calls.sql'), 'utf8');
        await pool.query(sql);
        console.log('Migration run successfully');

        // Verify
        const [fields] = await pool.query("SELECT id, name, show_in_call FROM form_fields WHERE name IN ('fecha_programacion', 'hora_programacion', 'comentarios_instalacion')");
        console.log('Updated Fields:', fields);

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

runMigration();
