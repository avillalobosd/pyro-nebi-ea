const { pool } = require('./src/config/db');
require('dotenv').config();

async function checkFields() {
    try {
        const [fields] = await pool.query("SELECT id, name, label, show_in_call FROM form_fields WHERE name IN ('fecha_programacion', 'hora_programacion', 'comentarios_instalacion')");
        console.log('Fields:', fields);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

checkFields();
